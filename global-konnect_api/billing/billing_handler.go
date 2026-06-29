package billing

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"time"

	"global-konnect-api/notifications"
	"global-konnect-api/payment" // Import your new payment package

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// UpgradeRequest maps the JSON payload from the React frontend
type UpgradeRequest struct {
	PlanID    string `json:"planId" binding:"required"`
	Gateway   string `json:"gateway" binding:"required"` // e.g., "STRIPE", "MPESA", "PAYSTACK"
	Phone     string `json:"phone"`                      // Required if gateway is MPESA
	ReturnURL string `json:"returnUrl"`                  // Required for Stripe/Paystack redirects
}

// PlanConfig defines your pricing table
type PlanConfig struct {
	Name     string
	Amount   float64
	Currency string
}

var pricingTable = map[string]PlanConfig{
	"premium_passport": {Name: "Premium Passport", Amount: 15.00, Currency: "USD"},
	"enterprise_hub":   {Name: "Enterprise Hub", Amount: 49.00, Currency: "USD"},
	"pro_networker":    {Name: "Pro Networker", Amount: 9.00, Currency: "USD"},
}

func UpgradeToPremium(c *gin.Context) {
	// 1. Securely extract the user ID
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// 2. Bind the requested plan and gateway details
	var req UpgradeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing required fields: planId and gateway."})
		return
	}

	// 3. Look up the pricing details
	plan, valid := pricingTable[req.PlanID]
	if !valid {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription plan selected."})
		return
	}

	// 4. Log subscription upgrade attempt (Asynchronous)
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        notifications.ActivityTypeSubscriptionChange,
			Status:      notifications.ActivityStatusPending,
			Description: fmt.Sprintf("Attempting to upgrade to %s plan", plan.Name),
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	// 5. Prepare Metadata for the Webhook Fulfiller
	metadataMap := map[string]string{
		"plan_id":   req.PlanID,
		"plan_name": plan.Name,
	}

	metadataBytes, err := json.Marshal(metadataMap)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to encode metadata"})
		return
	}

	// 6. Construct Payment Request
	paymentReq := payment.PaymentRequest{
		UserID:         userIDStr,
		Phone:          req.Phone,
		Amount:         plan.Amount,
		Currency:       plan.Currency,
		Reference:      "",
		Purpose:        payment.PurposeSubscription,
		Gateway:        req.Gateway,
		IdempotencyKey: fmt.Sprintf("upgrade_%s_%s_%d", userIDStr, req.PlanID, time.Now().Unix()),
		ReturnURL:      req.ReturnURL,
		Metadata:       json.RawMessage(metadataBytes),
	}

	// 7. Process the Checkout
	paymentService := payment.NewPaymentService(
		&payment.StripeProvider{},
		&payment.PaystackProvider{},
		payment.GetMpesaProvider(),
	)

	resp, err := paymentService.ProcessCheckout(c.Request.Context(), paymentReq)
	if err != nil {
		fmt.Printf("[BILLING INIT ERROR] Failed for user %s: %v\n", userIDStr, err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "Payment initialization failed."})
		return
	}

	// 8. Return Response
	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"type":        map[bool]string{true: "immediate", false: "redirect"}[resp.IsImmediate],
		"checkoutUrl": resp.CheckoutURL,
		"message":     resp.Message,
		"reference":   resp.GatewayReference,
	})
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
