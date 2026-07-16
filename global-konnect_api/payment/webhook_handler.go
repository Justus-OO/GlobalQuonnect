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
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Failed to read request body"})
		return
	}

	endpointSecret := config.Get("STRIPE_WEBHOOK_SECRET", "")
	sigHeader := c.GetHeader("Stripe-Signature")
	event, err := webhook.ConstructEvent(payload, sigHeader, endpointSecret)
	if err != nil {
		slog.Warn("Invalid Stripe webhook signature", "error", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid webhook signature"})
		return
	}

	if event.Type == "payment_intent.succeeded" {
		var pi stripe.PaymentIntent
		json.Unmarshal(event.Data.Raw, &pi)

		go func(gatewayRef string) {
			bgCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
			defer cancel()

			err := wh.PaymentService.VerifyAndFulfill(bgCtx, GatewayStripe, gatewayRef)
			if err != nil {
				slog.Error("Failed to fulfill Stripe payment", "ref", gatewayRef, "error", err)
			} else {
				slog.Info("Successfully fulfilled Stripe payment", "ref", gatewayRef)
			}
		}(pi.ID)
	}

	c.JSON(http.StatusOK, gin.H{"status": "received"})
}

// ============================================================================
// 2. PAYSTACK WEBHOOK
// ============================================================================
func (wh *WebhookController) HandlePaystack(c *gin.Context) {
	payload, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Failed to read request"})
		return
	}

	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	paystackSignature := c.GetHeader("x-paystack-signature")

	mac := hmac.New(sha512.New, []byte(secretKey))
	mac.Write(payload)
	expectedMAC := hex.EncodeToString(mac.Sum(nil))

	if paystackSignature != expectedMAC {
		slog.Warn("Invalid Paystack webhook signature")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid webhook signature"})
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
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	if event.Event == "charge.success" && event.Data.Status == "success" {
		go func(gatewayRef string) {
			bgCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
			defer cancel()

			err := wh.PaymentService.VerifyAndFulfill(bgCtx, GatewayPaystack, gatewayRef)
			if err != nil {
				slog.Error("Failed to fulfill Paystack payment", "ref", gatewayRef, "error", err)
			} else {
				slog.Info("Successfully fulfilled Paystack payment", "ref", gatewayRef)
			}
		}(event.Data.Reference)
	}

	c.JSON(http.StatusOK, gin.H{"status": "received"})
}

// ============================================================================
// 3. M-PESA WEBHOOK
// ============================================================================
func (wh *WebhookController) HandleMpesa(c *gin.Context) {
	var callbackData struct {
		Body struct {
			StkCallback struct {
				CheckoutRequestID string `json:"CheckoutRequestID"`
				ResultCode        int    `json:"ResultCode"`
			} `json:"stkCallback"`
		} `json:"Body"`
	}

	if err := c.ShouldBindJSON(&callbackData); err != nil {
		slog.Warn("Invalid Mpesa payload", "error", err)
		c.JSON(http.StatusOK, gin.H{"ResultCode": 1, "ResultDesc": "Rejected payload"})
		return
	}

	stk := callbackData.Body.StkCallback

	if stk.ResultCode == 0 {
		go func(gatewayRef string) {
			bgCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
			defer cancel()

			err := wh.PaymentService.VerifyAndFulfill(bgCtx, GatewayMpesa, gatewayRef)
			if err != nil {
				slog.Error("Failed to fulfill Mpesa payment", "ref", gatewayRef, "error", err)
			} else {
				slog.Info("Successfully fulfilled Mpesa payment", "ref", gatewayRef)
			}
		}(stk.CheckoutRequestID)
	} else {
		// Log failed M-Pesa transactions (e.g., user cancelled PIN prompt)
		slog.Info("Mpesa payment failed or cancelled by user", "ref", stk.CheckoutRequestID)

		bgCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'FAILED', updated_at = NOW() WHERE gateway_reference = $1", stk.CheckoutRequestID)
	}

	c.JSON(http.StatusOK, gin.H{"ResultCode": 0, "ResultDesc": "Accepted"})
}
