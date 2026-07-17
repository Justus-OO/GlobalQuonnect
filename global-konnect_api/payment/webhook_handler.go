package payment

import (
	"context"
	"crypto/hmac"
	"crypto/sha512"
	"encoding/hex"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"time"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"github.com/stripe/stripe-go/v76"
	"github.com/stripe/stripe-go/v76/webhook"
)

type WebhookController struct {
	PaymentService *Service
}

func NewWebhookController(ps *Service) *WebhookController {
	return &WebhookController{PaymentService: ps}
}

// ============================================================================
// 1. STRIPE WEBHOOK
// ============================================================================
func (wh *WebhookController) HandleStripe(c *gin.Context) {
	const MaxBodyBytes = int64(65536)
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, MaxBodyBytes)

	payload, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Read failed"})
		return
	}

	endpointSecret := config.Get("STRIPE_WEBHOOK_SECRET", "")
	sigHeader := c.GetHeader("Stripe-Signature")

	event, err := webhook.ConstructEvent(payload, sigHeader, endpointSecret)
	if err != nil {
		slog.Warn("Invalid Stripe webhook signature", "error", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid signature"})
		return
	}

	if event.Type == "payment_intent.succeeded" {
		var pi stripe.PaymentIntent
		if err := json.Unmarshal(event.Data.Raw, &pi); err != nil {
			slog.Error("Failed to unmarshal Stripe PI", "error", err)
			return
		}

		go func(gatewayRef string) {
			bgCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
			defer cancel()

			// The service handles idempotency, we just trigger fulfillment
			if err := wh.PaymentService.VerifyAndFulfill(bgCtx, GatewayStripe, gatewayRef); err != nil {
				slog.Error("Failed to fulfill Stripe payment", "ref", gatewayRef, "error", err)
			}
		}(pi.ID)
	}

	c.JSON(http.StatusOK, gin.H{"status": "success"})
}

// ============================================================================
// 2. PAYSTACK WEBHOOK (Added precise error handling)
// ============================================================================
func (wh *WebhookController) HandlePaystack(c *gin.Context) {
	payload, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.Status(http.StatusBadRequest)
		return
	}

	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	signature := c.GetHeader("x-paystack-signature")

	mac := hmac.New(sha512.New, []byte(secretKey))
	mac.Write(payload)
	expectedMAC := hex.EncodeToString(mac.Sum(nil))

	if signature != expectedMAC {
		slog.Warn("PAYSTACK_WEBHOOK_ATTACK: Invalid signature", "remote_addr", c.ClientIP())
		c.Status(http.StatusUnauthorized)
		return
	}

	var event struct {
		Event string `json:"event"`
		Data  struct {
			Reference string `json:"reference"`
			Status    string `json:"status"`
		} `json:"data"`
	}

	if err := json.Unmarshal(payload, &event); err != nil {
		c.Status(http.StatusBadRequest)
		return
	}

	if event.Event == "charge.success" && event.Data.Status == "success" {
		go func(ref string) {
			bgCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
			defer cancel()
			_ = wh.PaymentService.VerifyAndFulfill(bgCtx, GatewayPaystack, ref)
		}(event.Data.Reference)
	}

	c.Status(http.StatusOK)
}

// ============================================================================
// 3. M-PESA WEBHOOK (Refined for Safaricom Daraja)
// ============================================================================
func (wh *WebhookController) HandleMpesa(c *gin.Context) {
	var callbackData struct {
		Body struct {
			StkCallback struct {
				CheckoutRequestID string `json:"CheckoutRequestID"`
				ResultCode        int    `json:"ResultCode"`
				ResultDesc        string `json:"ResultDesc"`
			} `json:"stkCallback"`
		} `json:"Body"`
	}

	if err := c.ShouldBindJSON(&callbackData); err != nil {
		slog.Warn("Invalid Mpesa payload structure", "error", err)
		c.JSON(http.StatusOK, gin.H{"ResultCode": 1, "ResultDesc": "Invalid payload"})
		return
	}

	stk := callbackData.Body.StkCallback

	if stk.ResultCode == 0 {
		// Successful Payment
		go func(gatewayRef string) {
			bgCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
			defer cancel()
			_ = wh.PaymentService.VerifyAndFulfill(bgCtx, GatewayMpesa, gatewayRef)
		}(stk.CheckoutRequestID)
	} else {
		// Transaction failed or cancelled
		slog.Info("Mpesa payment terminal status", "ref", stk.CheckoutRequestID, "code", stk.ResultCode, "desc", stk.ResultDesc)

		bgCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		// Update status so the user knows they can retry
		config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'FAILED', updated_at = NOW() WHERE gateway_reference = $1", stk.CheckoutRequestID)
	}

	// Always return 200 OK to Safaricom to prevent webhook spam
	c.JSON(http.StatusOK, gin.H{"ResultCode": 0, "ResultDesc": "Accepted"})
}
