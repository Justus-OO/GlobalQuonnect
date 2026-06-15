package billing

import (
	"context"
	"errors"
	"fmt"
	"global-konnect-api/config"
	"net/http"

	"github.com/gin-gonic/gin"
)

// UpgradeToPremium handles the mock Stripe checkout success
func UpgradeToPremium(c *gin.Context) {
	// 1. Securely extract the user ID from the Auth Middleware
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// 2. Execute the database update
	_, err := config.DB.Exec(context.Background(),
		"UPDATE users SET is_premium = true WHERE id = $1",
		userIDStr,
	)

	// 3. Robust Error Handling
	if err != nil {
		// Log the EXACT PostgreSQL error and the affected user ID to your terminal
		fmt.Printf("[BILLING DB ERROR] Failed to upgrade user %s: %v\n", userIDStr, err)

		// Abort with a clean, secure error message for the React frontend
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to process premium upgrade. Please try again."))
		return
	}

	// 4. Send success response
	c.JSON(http.StatusOK, gin.H{
		"success":   true,
		"message":   "Welcome to Premium Passport!",
		"isPremium": true,
	})
}
