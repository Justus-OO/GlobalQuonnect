package billing

import (
	"context"
	"errors"
	"fmt"
	"net/http"

	"global-konnect-api/config"
	"global-konnect-api/mailer" // Import your new mailer package
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// UpgradeRequest maps the JSON payload from the React frontend
type UpgradeRequest struct {
	PlanID string `json:"planId" binding:"required"`
}

// UpgradeToPremium handles plan-based Stripe checkout success and email dispatch
func UpgradeToPremium(c *gin.Context) {
	// 1. Securely extract the user ID
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// 2. Bind the requested plan from the frontend
	var req UpgradeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "A valid planId is required to upgrade."})
		return
	}

	// Map the frontend planId to a readable database/email name
	validPlans := map[string]string{
		"premium_passport": "Premium Passport",
		"enterprise_hub":   "Enterprise Hub",
		"pro_networker":    "Pro Networker",
	}

	planName, valid := validPlans[req.PlanID]
	if !valid {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription plan selected."})
		return
	}

	// Log subscription upgrade attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        notifications.ActivityTypeSubscriptionChange,
			Status:      notifications.ActivityStatusPending,
			Description: fmt.Sprintf("Attempting to upgrade to %s plan", planName),
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	// 3. Execute the database update AND retrieve user details in ONE query
	var fullName, userEmail string
	query := `
		UPDATE users 
		SET is_premium = true, subscription_plan = $1 
		WHERE id = $2 
		RETURNING full_name, email
	`

	err := config.DB.QueryRow(context.Background(), query, planName, userIDStr).Scan(&fullName, &userEmail)

	// 4. Robust Error Handling
	if err != nil {
		fmt.Printf("[BILLING DB ERROR] Failed to upgrade user %s: %v\n", userIDStr, err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to process premium upgrade. Please contact support."))
		return
	}

	// 5. Fire off the Welcome Email asynchronously (Non-Blocking)
	go func() {
		emailData := map[string]string{
			"Name":       fullName,
			"PlanName":   planName,
			"ReceiptURL": "https://yourfrontend.com/app/premium/receipts", // Can be dynamic later
		}

		// Uses the database-backed template we created earlier
		err := mailer.SendTemplateEmail([]string{userEmail}, "premium_upgrade", emailData)
		if err != nil {
			fmt.Printf("[BILLING MAILER FAULT] Failed to send upgrade receipt to %s: %v\n", userEmail, err)
		}
	}()

	// 6. Send immediate success response to React
	c.JSON(http.StatusOK, gin.H{
		"success":   true,
		"message":   fmt.Sprintf("Welcome to %s!", planName),
		"isPremium": true,
		"plan":      planName,
	})
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
