package payment

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha512"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"

	"global-konnect-api/config" // Import your dynamic config manager

	"github.com/gin-gonic/gin"
)

// PaystackProvider no longer stores the SecretKey locally.
// It retrieves it securely from the in-memory database cache.
type PaystackProvider struct{}

func (p *PaystackProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	// 1. Fetch the live API key from the database cache
	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	if secretKey == "" {
		return nil, errors.New("paystack payment gateway is not configured in system settings")
	}

	url := "https://api.paystack.co/transaction/initialize"

	// Include standard data required by Paystack
	payload := map[string]interface{}{
		"email":        req.Email,
		"amount":       int(req.Amount * 100), // Kobo/Cents
		"currency":     req.Currency,
		"reference":    req.Reference, // Use our internal ID as the Paystack ref
		"callback_url": req.ReturnURL,
	}

	body, _ := json.Marshal(payload)
	httpReq, _ := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))

	// Use the dynamically fetched secret key
	httpReq.Header.Set("Authorization", "Bearer "+secretKey)
	httpReq.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var result struct {
		Status bool `json:"status"`
		Data   struct {
			AuthorizationURL string `json:"authorization_url"`
			Reference        string `json:"reference"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil || !result.Status {
		return nil, fmt.Errorf("paystack initialization failed")
	}

	return &PaymentResponse{
		GatewayReference: result.Data.Reference,
		CheckoutURL:      result.Data.AuthorizationURL,
		IsImmediate:      false,
	}, nil
}

func (p *PaystackProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	// 1. Fetch the live API key from the database cache
	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	if secretKey == "" {
		return false, errors.New("paystack payment gateway is not configured in system settings")
	}

	url := fmt.Sprintf("https://api.paystack.co/transaction/verify/%s", gatewayRef)

	httpReq, _ := http.NewRequestWithContext(ctx, "GET", url, nil)

	// Use the dynamically fetched secret key
	httpReq.Header.Set("Authorization", "Bearer "+secretKey)

	client := &http.Client{}
	resp, err := client.Do(httpReq)
	if err != nil {
		return false, err
	}
	defer resp.Body.Close()

	var result struct {
		Data struct {
			Status string `json:"status"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return false, err
	}

	return result.Data.Status == "success", nil
}
func HandlePaystackWebhook(c *gin.Context) {
	payload, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Failed to read request body"})
		return
	}

	// 1. Fetch the Paystack Secret Key (Paystack uses the Secret Key for signing)
	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	if secretKey == "" {
		fmt.Println("[PAYSTACK WEBHOOK CRITICAL] Missing secret key in config")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Server configuration error"})
		return
	}

	// 2. Verify HMAC SHA512 Signature
	paystackSignature := c.GetHeader("x-paystack-signature")
	mac := hmac.New(sha512.New, []byte(secretKey))
	mac.Write(payload)
	expectedMAC := hex.EncodeToString(mac.Sum(nil))

	if paystackSignature != expectedMAC {
		fmt.Printf("[PAYSTACK WEBHOOK REJECTED] Invalid signature. Expected %s, got %s\n", expectedMAC, paystackSignature)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid webhook signature"})
		return
	}

	// 3. Parse Event
	var event struct {
		Event string `json:"event"`
		Data  struct {
			Reference string  `json:"reference"`
			Status    string  `json:"status"`
			Amount    float64 `json:"amount"` // Note: Paystack amount is in kobo/pesewas (smallest currency unit)
		} `json:"data"`
	}

	if err := json.Unmarshal(payload, &event); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON payload"})
		return
	}

	// 4. Decoupled Processing
	go func(evt string, ref string, status string) {
		bgCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		if evt == "charge.success" && status == "success" {
			fmt.Printf("[PAYSTACK WEBHOOK] SUCCESS - Ref: %s\n", ref)

			// UPDATE DATABASE
			_, err := config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'Completed', updated_at = NOW() WHERE gateway_reference = $1", ref)
			if err != nil {
				fmt.Printf("[DB CRITICAL] Failed to mark Paystack payment %s as completed: %v\n", ref, err)
			}
		} else if evt == "charge.failed" {
			fmt.Printf("[PAYSTACK WEBHOOK] FAILED - Ref: %s\n", ref)

			// UPDATE DATABASE
			config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'Failed', updated_at = NOW() WHERE gateway_reference = $1", ref)
		}
	}(event.Event, event.Data.Reference, event.Data.Status)

	// 5. Always return 200 OK immediately
	c.JSON(http.StatusOK, gin.H{"status": "received"})
}
