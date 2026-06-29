package payment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"

	"global-konnect-api/config" // Import your dynamic config manager

	"github.com/gin-gonic/gin"
	"github.com/stripe/stripe-go/v76"
	"github.com/stripe/stripe-go/v76/checkout/session"
	"github.com/stripe/stripe-go/v76/webhook"
)

// StripeProvider no longer needs to store the SecretKey locally.
// It will pull it dynamically on every request.
type StripeProvider struct{}

func (s *StripeProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	// 1. Fetch the live API key from the database cache
	secretKey := config.Get("STRIPE_API_SECRET", "")
	if secretKey == "" {
		return nil, errors.New("stripe payment gateway is not configured in system settings")
	}
	stripe.Key = secretKey

	// 2. Setup Stripe Checkout session parameters
	params := &stripe.CheckoutSessionParams{
		PaymentMethodTypes: stripe.StringSlice([]string{"card"}),
		LineItems: []*stripe.CheckoutSessionLineItemParams{
			{
				PriceData: &stripe.CheckoutSessionLineItemPriceDataParams{
					Currency: stripe.String(req.Currency),
					ProductData: &stripe.CheckoutSessionLineItemPriceDataProductDataParams{
						Name: stripe.String(string(req.Purpose)),
					},
					UnitAmount: stripe.Int64(int64(req.Amount * 100)), // Stripe expects cents
				},
				Quantity: stripe.Int64(1),
			},
		},
		ClientReferenceID: stripe.String(req.Reference),
		Mode:              stripe.String(string(stripe.CheckoutSessionModePayment)),
		SuccessURL:        stripe.String(req.ReturnURL + "?status=success"),
		CancelURL:         stripe.String(req.ReturnURL + "?status=cancelled"),
	}

	// 3. Apply Idempotency Key to prevent duplicate charges
	params.SetIdempotencyKey(req.IdempotencyKey)

	// 4. Create the session
	sess, err := session.New(params)
	if err != nil {
		return nil, err
	}

	return &PaymentResponse{
		GatewayReference: sess.ID,
		CheckoutURL:      sess.URL,
		IsImmediate:      false,
	}, nil
}

func (s *StripeProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	// 1. Fetch the live API key from the database cache
	secretKey := config.Get("STRIPE_API_SECRET", "")
	if secretKey == "" {
		return false, errors.New("stripe payment gateway is not configured in system settings")
	}
	stripe.Key = secretKey

	// 2. Query Stripe for the actual status
	sess, err := session.Get(gatewayRef, nil)
	if err != nil {
		return false, err
	}

	// Return true ONLY if Stripe confirms the money was captured
	return sess.PaymentStatus == stripe.CheckoutSessionPaymentStatusPaid, nil
}
func HandleStripeWebhook(c *gin.Context) {
	// 1. Stripe recommends limiting body size to prevent malicious large payloads
	const MaxBodyBytes = int64(65536)
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, MaxBodyBytes)

	payload, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Failed to read request body"})
		return
	}

	// 2. Fetch the Webhook Secret (Different from the API Secret Key)
	endpointSecret := config.Get("STRIPE_WEBHOOK_", "")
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
		case "checkout.session.completed":
			var session stripe.CheckoutSession
			if err := json.Unmarshal(e.Data.Raw, &session); err != nil {
				fmt.Printf("[STRIPE PARSE ERROR] %v\n", err)
				return
			}

			reqID := session.ClientReferenceID // This maps to req.Reference in InitializePayment
			paymentIntent := session.PaymentIntent.ID

			if session.PaymentStatus == stripe.CheckoutSessionPaymentStatusPaid {
				fmt.Printf("[STRIPE WEBHOOK] SUCCESS - Ref: %s, Intent: %s\n", reqID, paymentIntent)

				// UPDATE DATABASE
				_, err := config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'Completed', gateway_receipt = $1, updated_at = NOW() WHERE gateway_reference = $2", paymentIntent, reqID)
				if err != nil {
					fmt.Printf("[DB CRITICAL] Failed to mark Stripe payment %s as completed: %v\n", reqID, err)
				}
			}

		case "checkout.session.expired":
			var session stripe.CheckoutSession
			json.Unmarshal(e.Data.Raw, &session)
			reqID := session.ClientReferenceID

			fmt.Printf("[STRIPE WEBHOOK] EXPIRED - Ref: %s\n", reqID)
			config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'Failed', updated_at = NOW() WHERE gateway_reference = $1", reqID)
		}
	}(event)

	// 5. Always return 200 OK immediately
	c.JSON(http.StatusOK, gin.H{"status": "received"})
}
