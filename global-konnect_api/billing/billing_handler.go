package billing

import (
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"strings"

	"global-konnect-api/config"
	"global-konnect-api/payment"

	"github.com/gin-gonic/gin"
)

// ============================================================================
// 1. DATA STRUCTURES
// ============================================================================

// UpgradePayload securely defines the initialization request.
// Amount and Currency are intentionally omitted so the client cannot dictate the price.
type UpgradePayload struct {
	PlanName       string `json:"planName" binding:"required"`
	Gateway        string `json:"gateway" binding:"required"`
	IdempotencyKey string `json:"idempotencyKey" binding:"required"`
	Phone          string `json:"phone"` // Optional, required for M-PESA
}

// VerifyPayload defines the verification request after modal closure.
type VerifyPayload struct {
	PlanName         string `json:"planName" binding:"required"`
	Gateway          string `json:"gateway" binding:"required"`
	GatewayReference string `json:"gatewayReference" binding:"required"`
}

// ============================================================================
// 2. CHECKOUT INITIALIZATION
// ============================================================================

func UpgradeToPremium(c *gin.Context, paymentService *payment.Service) {
	userIDStr := c.GetString("userID")
	if userIDStr == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req UpgradePayload
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.Error("Invalid upgrade payload", "error", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload. Missing required fields."})
		return
	}

	ctx := c.Request.Context()

	// 1. Dynamic Pricing: Security Check
	// Fetch the absolute source-of-truth price from the database using the requested Plan Name.
	var dbAmount float64
	var dbCurrency string
	var planID string

	err := config.DB.QueryRow(ctx,
		"SELECT id, amount, currency FROM pricing_plans WHERE name = $1 AND is_active = true",
		req.PlanName).Scan(&planID, &dbAmount, &dbCurrency)

	if err != nil {
		slog.Warn("Attempted upgrade with invalid plan name", "planName", req.PlanName, "userID", userIDStr)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or inactive subscription plan."})
		return
	}

	// 2. Metadata for Webhook & Verification
	metadataMap := map[string]string{
		"plan_id":   planID,
		"plan_name": req.PlanName,
	}
	metadataBytes, _ := json.Marshal(metadataMap)

	// 3. Construct Secure Payment Request
	paymentReq := payment.PaymentRequest{
		UserID:         userIDStr,
		Amount:         dbAmount,   // SECURE: Pulled directly from DB
		Currency:       dbCurrency, // SECURE: Pulled directly from DB
		Purpose:        payment.PurposeSubscription,
		Gateway:        req.Gateway,
		Phone:          req.Phone,
		IdempotencyKey: req.IdempotencyKey,
		Metadata:       json.RawMessage(metadataBytes),
	}

	// 4. Trigger Injected Payment Service
	resp, err := paymentService.ProcessCheckout(ctx, paymentReq)
	if err != nil {
		slog.Error("Billing initialization failed", "error", err, "userID", userIDStr)
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}

	// 5. Return Success to Frontend
	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"message":     resp.Message,
		"checkoutUrl": resp.CheckoutURL,
		"actionUrl":   resp.GatewayReference,
		"reference":   resp.GatewayReference,
	})
}

// ============================================================================
// 3. PAYMENT VERIFICATION & FULFILLMENT
// ============================================================================

func VerifyAndUpgradePlan(c *gin.Context, paymentService *payment.Service) {
	var payload VerifyPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		fmt.Printf("[BILLING VERIFY] Payload parse error: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid verification payload format"})
		return
	}

	ctx := c.Request.Context()
	gateway := payment.PaymentGateway(strings.ToUpper(payload.Gateway))

	// 1. Unified Fulfillment
	// This delegates the DB transaction, receipt generation, and row locking
	// directly to the isolated payment service.
	err := paymentService.VerifyAndFulfill(ctx, gateway, payload.GatewayReference)

	if err != nil {
		slog.Error("Verification and fulfillment failed",
			"error", err,
			"gateway", gateway,
			"ref", payload.GatewayReference,
			"plan", payload.PlanName)

		c.JSON(http.StatusPaymentRequired, gin.H{
			"success": false,
			"error":   "Payment verification failed: " + err.Error(),
		})
		return
	}

	// 2. Success Response
	slog.Info("Plan successfully upgraded via payment verification",
		"gateway", gateway,
		"ref", payload.GatewayReference,
		"plan", payload.PlanName)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Subscription verified and upgraded successfully",
	})
}
