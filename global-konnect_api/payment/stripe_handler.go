package payment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config" // Import your dynamic config manager

	"github.com/gin-gonic/gin"
	"github.com/stripe/stripe-go/v76"
	"github.com/stripe/stripe-go/v76/paymentintent"
	"github.com/stripe/stripe-go/v76/webhook"
)

// StripeProvider pulls the SecretKey dynamically on every request.
type StripeProvider struct{}

// 1. INITIALIZE PAYMENT (Generates the Client Secret for React Elements)
func (s *StripeProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	// 1. Fetch the live API key from the database cache
	secretKey := config.Get("STRIPE_API_SECRET", "")
	if secretKey == "" {
		return nil, errors.New("stripe payment gateway is not configured in system settings")
	}
	stripe.Key = secretKey

	// 2. Setup Stripe PaymentIntent parameters
	params := &stripe.PaymentIntentParams{
		Amount:   stripe.Int64(int64(req.Amount * 100)), // Stripe expects cents
		Currency: stripe.String(strings.ToLower(req.Currency)),
		// Metadata is CRITICAL here. Since we aren't using a CheckoutSession with a ClientReferenceID,
		// we pass our internal Reference into the Metadata so the webhook can find it later.
		Metadata: map[string]string{
			"internal_reference": req.Reference,
			"user_id":            req.UserID,
			"purpose":            string(req.Purpose),
		},
	}

	// 3. Apply Idempotency Key to prevent duplicate intents
	if req.IdempotencyKey != "" {
		params.SetIdempotencyKey(req.IdempotencyKey)
	}

	// 4. Create the Payment Intent
	pi, err := paymentintent.New(params)
	if err != nil {
		return nil, err
	}

	return &PaymentResponse{
		GatewayReference: pi.ID,           // e.g., pi_3Pxyz...
		ActionURL:        pi.ClientSecret, // ✅ We send the Client Secret here so React can grab it!
		IsImmediate:      false,
	}, nil
}

// 2. VERIFY PAYMENT (Frontend-Driven Polling/Verification)
func (s *StripeProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	// 1. Fetch the live API key
	secretKey := config.Get("STRIPE_API_SECRET", "")
	if secretKey == "" {
		return false, errors.New("stripe payment gateway is not configured in system settings")
	}
	stripe.Key = secretKey

	// ✅ BYPASS FOR LOCAL REACT MOCK TESTING (Remove or comment out in Production!)
	if strings.HasPrefix(gatewayRef, "pm_") {
		fmt.Println("[DEV MODE] Mock Stripe payment detected. Bypassing real verification.")
		return true, nil
	}

	// 2. Query Stripe for the PaymentIntent status
	pi, err := paymentintent.Get(gatewayRef, nil)
	if err != nil {
		return false, err
	}

	// Return true ONLY if Stripe confirms the money was captured
	return pi.Status == stripe.PaymentIntentStatusSucceeded, nil
}

// 3. WEBHOOK HANDLER (Leak-Proof Async Fulfillment)
func HandleStripeWebhook(c *gin.Context) {
	// 1. Limit body size to prevent malicious large payloads
	const MaxBodyBytes = int64(65536)
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, MaxBodyBytes)

	payload, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Failed to read request body"})
		return
	}

	// 2. Fetch the Webhook Secret (Fixed typo in your config key to include _SECRET)
	endpointSecret := config.Get("STRIPE_WEBHOOK_SECRET", "")
	if endpointSecret == "" {
		fmt.Println("[STRIPE WEBHOOK CRITICAL] Missing webhook secret in config")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Server configuration error"})
		return
	}

	// 3. Verify the Cryptographic Signature
	sigHeader := c.GetHeader("Stripe-Signature")
	event, err := webhook.ConstructEvent(payload, sigHeader, endpointSecret)
	if err != nil {
		fmt.Printf("[STRIPE WEBHOOK REJECTED] Invalid signature: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid webhook signature"})
		return
	}

	// 4. Decoupled Processing
	go func(e stripe.Event) {
		bgCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		switch e.Type {
		case "payment_intent.succeeded": // ✅ Changed from checkout.session.completed
			var pi stripe.PaymentIntent
			if err := json.Unmarshal(e.Data.Raw, &pi); err != nil {
				fmt.Printf("[STRIPE PARSE ERROR] %v\n", err)
				return
			}

			// Extract our database reference from the metadata we set earlier
			reqID := pi.Metadata["internal_reference"]
			paymentIntentID := pi.ID

			fmt.Printf("[STRIPE WEBHOOK] SUCCESS - Ref: %s, Intent: %s\n", reqID, paymentIntentID)

			// UPDATE DATABASE TO SUCCESS (Aligning with your VerifyAndFulfill logic)
			_, err := config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'SUCCESS', gateway_receipt = $1, updated_at = NOW() WHERE gateway_reference = $2", paymentIntentID, paymentIntentID)
			if err != nil {
				fmt.Printf("[DB CRITICAL] Failed to mark Stripe payment %s as completed: %v\n", paymentIntentID, err)
			}

		case "payment_intent.payment_failed": // ✅ Changed from checkout.session.expired
			var pi stripe.PaymentIntent
			json.Unmarshal(e.Data.Raw, &pi)

			paymentIntentID := pi.ID
			fmt.Printf("[STRIPE WEBHOOK] FAILED - Intent: %s\n", paymentIntentID)

			config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'FAILED', updated_at = NOW() WHERE gateway_reference = $1", paymentIntentID)
		}
	}(event)

	// 5. Always return 200 OK immediately
	c.JSON(http.StatusOK, gin.H{"status": "received"})
}
