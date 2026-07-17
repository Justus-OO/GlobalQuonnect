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

type UpgradePayload struct {
	PlanName       string `json:"planName" binding:"required"`
	Gateway        string `json:"gateway" binding:"required"`
	IdempotencyKey string `json:"idempotencyKey" binding:"required"`
	Phone          string `json:"phone"`
}

type VerifyPayload struct {
	PlanName         string `json:"planName" binding:"required"`
	Gateway          string `json:"gateway" binding:"required"`
	GatewayReference string `json:"gatewayReference" binding:"required"`
}

// ============================================================================
// 2. CHECKOUT INITIALIZATION (Unified)
// ============================================================================

func UpgradeToPremium(c *gin.Context, paymentService *payment.Service) {
	userIDStr := c.GetString("userID")
	if userIDStr == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req UpgradePayload
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request parameters."})
		return
	}

	ctx := c.Request.Context()
	var dbAmount float64
	var dbCurrency string
	var entityID string
	var purpose payment.PaymentPurpose
	var metadataMap map[string]string

	// BRANCH: Determine if buying Credits or a Subscription
	if strings.Contains(strings.ToLower(req.PlanName), "credit") {
		// Handle Credits
		purpose = payment.PurposeCredits
		err := config.DB.QueryRow(ctx,
			"SELECT id, amount, currency, credits_amount FROM credit_packages WHERE name = $1 AND is_active = true",
			req.PlanName).Scan(&entityID, &dbAmount, &dbCurrency, &metadataMap) // Note: Adjust SQL to store credits_amount in meta

		// Simplified SQL approach for readability:
		var creditAmount int
		err = config.DB.QueryRow(ctx, "SELECT id, amount, currency, credits_amount FROM credit_packages WHERE name = $1", req.PlanName).Scan(&entityID, &dbAmount, &dbCurrency, &creditAmount)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid credit package selected."})
			return
		}
		metadataMap = map[string]string{"credits": fmt.Sprintf("%d", creditAmount)}
	} else {
		// Handle Subscription
		purpose = payment.PurposeSubscription
		err := config.DB.QueryRow(ctx,
			"SELECT id, amount, currency FROM public_pricing_plans WHERE name = $1 AND is_active = true",
			req.PlanName).Scan(&entityID, &dbAmount, &dbCurrency)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or inactive subscription plan."})
			return
		}
		metadataMap = map[string]string{"plan_id": entityID, "plan_name": req.PlanName}
	}

	// Construct Payload
	metadataBytes, _ := json.Marshal(metadataMap)
	paymentReq := payment.PaymentRequest{
		UserID:         userIDStr,
		Amount:         dbAmount,
		Currency:       dbCurrency,
		Purpose:        purpose,
		Gateway:        req.Gateway,
		Phone:          req.Phone,
		IdempotencyKey: req.IdempotencyKey,
		Metadata:       json.RawMessage(metadataBytes),
	}

	// Process
	resp, err := paymentService.ProcessCheckout(ctx, paymentReq)
	if err != nil {
		slog.Error("Billing initialization failed", "error", err, "userID", userIDStr)
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"checkoutUrl": resp.CheckoutURL,
		"actionUrl":   resp.GatewayReference,
	})
}

// ============================================================================
// 3. PAYMENT VERIFICATION (Unified)
// ============================================================================

func VerifyAndUpgradePlan(c *gin.Context, paymentService *payment.Service) {
	var payload VerifyPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid verification payload"})
		return
	}

	ctx := c.Request.Context()
	gateway := payment.PaymentGateway(strings.ToUpper(payload.Gateway))

	// Fulfillment logic is delegated to the payment service, which uses
	// the Purpose stored in the billing_transactions table to route
	// the DB update correctly (Update User Credits vs Update Subscription Status).
	err := paymentService.VerifyAndFulfill(ctx, gateway, payload.GatewayReference)

	if err != nil {
		slog.Error("Verification failed", "ref", payload.GatewayReference, "error", err)
		c.JSON(http.StatusPaymentRequired, gin.H{"success": false, "error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Successfully updated account."})
}