package notifications

import (
	"context"
	"errors"
	"fmt"
	"net/http"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// GetNotificationPreferences retrieves notification preferences for the current user
// SECURITY: Users can only view their own preferences
func GetNotificationPreferences(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	ctx := context.Background()

	var prefs NotificationPreference
	err := config.DB.QueryRow(ctx, `
		SELECT id, user_id, email_on_job_application, email_on_job_rejection,
		       email_on_job_accepted, email_on_profile_view, email_on_follow_user,
		       email_on_message, email_on_admin_alert, email_on_billing_update,
		       email_on_security_alert, email_on_system_maintenance,
		       in_app_notifications_enabled, push_notifications_enabled,
		       quiet_hours_start, quiet_hours_end, digest_frequency,
		       created_at, updated_at
		FROM notification_preferences
		WHERE user_id = $1
	`, userID).Scan(
		&prefs.ID, &prefs.UserID, &prefs.EmailOnJobApplication, &prefs.EmailOnJobRejection,
		&prefs.EmailOnJobAccepted, &prefs.EmailOnProfileView, &prefs.EmailOnFollowUser,
		&prefs.EmailOnMessage, &prefs.EmailOnAdminAlert, &prefs.EmailOnBillingUpdate,
		&prefs.EmailOnSecurityAlert, &prefs.EmailOnSystemMaintenance,
		&prefs.InAppNotificationsEnabled, &prefs.PushNotificationsEnabled,
		&prefs.QuietHoursStart, &prefs.QuietHoursEnd, &prefs.DigestFrequency,
		&prefs.CreatedAt, &prefs.UpdatedAt,
	)

	if err != nil {
		if err == pgx.ErrNoRows {
			// Return default preferences if none exist yet
			defaultPrefs := getDefaultPreferences()
			defaultPrefs.UserID = userID.(uuid.UUID)
			c.JSON(http.StatusOK, defaultPrefs)
			return
		}
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, prefs)
}

// UpdateNotificationPreferences updates notification preferences for the current user
// SECURITY: Users can only update their own preferences
func UpdateNotificationPreferences(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	var input UpdateNotificationPreferenceInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, err)
		return
	}

	// Validate quiet hours
	if input.QuietHoursStart != nil && input.QuietHoursEnd != nil {
		if *input.QuietHoursStart < 0 || *input.QuietHoursStart > 23 {
			c.AbortWithError(http.StatusBadRequest, errors.New("quiet hours start must be between 0 and 23"))
			return
		}
		if *input.QuietHoursEnd < 0 || *input.QuietHoursEnd > 23 {
			c.AbortWithError(http.StatusBadRequest, errors.New("quiet hours end must be between 0 and 23"))
			return
		}
	}

	// Validate digest frequency
	if input.DigestFrequency != nil {
		validFrequencies := map[string]bool{
			"instant": true,
			"daily":   true,
			"weekly":  true,
			"never":   true,
		}
		if !validFrequencies[*input.DigestFrequency] {
			c.AbortWithError(http.StatusBadRequest, errors.New("invalid digest frequency"))
			return
		}
	}

	ctx := context.Background()

	// Build dynamic update query based on provided fields
	updateFields := "updated_at = NOW()"
	var args []interface{}
	argCount := 1

	if input.EmailOnJobApplication != nil {
		updateFields += fmt.Sprintf(", email_on_job_application = $%d", argCount)
		args = append(args, *input.EmailOnJobApplication)
		argCount++
	}
	if input.EmailOnJobRejection != nil {
		updateFields += fmt.Sprintf(", email_on_job_rejection = $%d", argCount)
		args = append(args, *input.EmailOnJobRejection)
		argCount++
	}
	if input.EmailOnJobAccepted != nil {
		updateFields += fmt.Sprintf(", email_on_job_accepted = $%d", argCount)
		args = append(args, *input.EmailOnJobAccepted)
		argCount++
	}
	if input.EmailOnProfileView != nil {
		updateFields += fmt.Sprintf(", email_on_profile_view = $%d", argCount)
		args = append(args, *input.EmailOnProfileView)
		argCount++
	}
	if input.EmailOnFollowUser != nil {
		updateFields += fmt.Sprintf(", email_on_follow_user = $%d", argCount)
		args = append(args, *input.EmailOnFollowUser)
		argCount++
	}
	if input.EmailOnMessage != nil {
		updateFields += fmt.Sprintf(", email_on_message = $%d", argCount)
		args = append(args, *input.EmailOnMessage)
		argCount++
	}
	if input.EmailOnAdminAlert != nil {
		updateFields += fmt.Sprintf(", email_on_admin_alert = $%d", argCount)
		args = append(args, *input.EmailOnAdminAlert)
		argCount++
	}
	if input.EmailOnBillingUpdate != nil {
		updateFields += fmt.Sprintf(", email_on_billing_update = $%d", argCount)
		args = append(args, *input.EmailOnBillingUpdate)
		argCount++
	}
	if input.EmailOnSecurityAlert != nil {
		updateFields += fmt.Sprintf(", email_on_security_alert = $%d", argCount)
		args = append(args, *input.EmailOnSecurityAlert)
		argCount++
	}
	if input.EmailOnSystemMaintenance != nil {
		updateFields += fmt.Sprintf(", email_on_system_maintenance = $%d", argCount)
		args = append(args, *input.EmailOnSystemMaintenance)
		argCount++
	}
	if input.InAppNotificationsEnabled != nil {
		updateFields += fmt.Sprintf(", in_app_notifications_enabled = $%d", argCount)
		args = append(args, *input.InAppNotificationsEnabled)
		argCount++
	}
	if input.PushNotificationsEnabled != nil {
		updateFields += fmt.Sprintf(", push_notifications_enabled = $%d", argCount)
		args = append(args, *input.PushNotificationsEnabled)
		argCount++
	}
	if input.QuietHoursStart != nil {
		updateFields += fmt.Sprintf(", quiet_hours_start = $%d", argCount)
		args = append(args, *input.QuietHoursStart)
		argCount++
	}
	if input.QuietHoursEnd != nil {
		updateFields += fmt.Sprintf(", quiet_hours_end = $%d", argCount)
		args = append(args, *input.QuietHoursEnd)
		argCount++
	}
	if input.DigestFrequency != nil {
		updateFields += fmt.Sprintf(", digest_frequency = $%d", argCount)
		args = append(args, *input.DigestFrequency)
		argCount++
	}

	// Add user_id to args
	args = append(args, userID)

	query := fmt.Sprintf(`
		UPDATE notification_preferences
		SET %s
		WHERE user_id = $%d
	`, updateFields, argCount)

	result, err := config.DB.Exec(ctx, query, args...)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	if result.RowsAffected() == 0 {
		// Preferences don't exist, create them
		if err := InitializeUserNotificationPreferences(ctx, userID.(uuid.UUID)); err != nil {
			c.AbortWithError(http.StatusInternalServerError, err)
			return
		}

		// Retry the update
		result, err = config.DB.Exec(ctx, query, args...)
		if err != nil {
			c.AbortWithError(http.StatusInternalServerError, err)
			return
		}
	}

	// Return updated preferences
	var updatedPrefs NotificationPreference
	err = config.DB.QueryRow(ctx, `
		SELECT id, user_id, email_on_job_application, email_on_job_rejection,
		       email_on_job_accepted, email_on_profile_view, email_on_follow_user,
		       email_on_message, email_on_admin_alert, email_on_billing_update,
		       email_on_security_alert, email_on_system_maintenance,
		       in_app_notifications_enabled, push_notifications_enabled,
		       quiet_hours_start, quiet_hours_end, digest_frequency,
		       created_at, updated_at
		FROM notification_preferences
		WHERE user_id = $1
	`, userID).Scan(
		&updatedPrefs.ID, &updatedPrefs.UserID, &updatedPrefs.EmailOnJobApplication, &updatedPrefs.EmailOnJobRejection,
		&updatedPrefs.EmailOnJobAccepted, &updatedPrefs.EmailOnProfileView, &updatedPrefs.EmailOnFollowUser,
		&updatedPrefs.EmailOnMessage, &updatedPrefs.EmailOnAdminAlert, &updatedPrefs.EmailOnBillingUpdate,
		&updatedPrefs.EmailOnSecurityAlert, &updatedPrefs.EmailOnSystemMaintenance,
		&updatedPrefs.InAppNotificationsEnabled, &updatedPrefs.PushNotificationsEnabled,
		&updatedPrefs.QuietHoursStart, &updatedPrefs.QuietHoursEnd, &updatedPrefs.DigestFrequency,
		&updatedPrefs.CreatedAt, &updatedPrefs.UpdatedAt,
	)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"message":     "Notification preferences updated successfully",
		"preferences": updatedPrefs,
	})
}

// ResetNotificationPreferences resets preferences to default values
// SECURITY: Users can only reset their own preferences
func ResetNotificationPreferences(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	ctx := context.Background()
	defaults := getDefaultPreferences()

	query := `
		UPDATE notification_preferences
		SET email_on_job_application = $1,
		    email_on_job_rejection = $2,
		    email_on_job_accepted = $3,
		    email_on_profile_view = $4,
		    email_on_follow_user = $5,
		    email_on_message = $6,
		    email_on_admin_alert = $7,
		    email_on_billing_update = $8,
		    email_on_security_alert = $9,
		    email_on_system_maintenance = $10,
		    in_app_notifications_enabled = $11,
		    push_notifications_enabled = $12,
		    quiet_hours_start = NULL,
		    quiet_hours_end = NULL,
		    digest_frequency = $13,
		    updated_at = NOW()
		WHERE user_id = $14
	`

	_, err := config.DB.Exec(ctx, query,
		defaults.EmailOnJobApplication,
		defaults.EmailOnJobRejection,
		defaults.EmailOnJobAccepted,
		defaults.EmailOnProfileView,
		defaults.EmailOnFollowUser,
		defaults.EmailOnMessage,
		defaults.EmailOnAdminAlert,
		defaults.EmailOnBillingUpdate,
		defaults.EmailOnSecurityAlert,
		defaults.EmailOnSystemMaintenance,
		defaults.InAppNotificationsEnabled,
		defaults.PushNotificationsEnabled,
		defaults.DigestFrequency,
		userID,
	)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Notification preferences reset to defaults",
	})
}

// DisableAllNotifications disables all notifications for the user
// SECURITY: Users can only disable their own notifications
func DisableAllNotifications(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	ctx := context.Background()

	query := `
		UPDATE notification_preferences
		SET email_on_job_application = FALSE,
		    email_on_job_rejection = FALSE,
		    email_on_job_accepted = FALSE,
		    email_on_profile_view = FALSE,
		    email_on_follow_user = FALSE,
		    email_on_message = FALSE,
		    email_on_admin_alert = FALSE,
		    email_on_billing_update = FALSE,
		    email_on_security_alert = FALSE,
		    email_on_system_maintenance = FALSE,
		    in_app_notifications_enabled = FALSE,
		    push_notifications_enabled = FALSE,
		    updated_at = NOW()
		WHERE user_id = $1
	`

	_, err := config.DB.Exec(ctx, query, userID)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "All notifications disabled",
	})
}

// EnableAllNotifications enables all notifications for the user
// SECURITY: Users can only enable their own notifications
func EnableAllNotifications(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	ctx := context.Background()

	query := `
		UPDATE notification_preferences
		SET email_on_job_application = TRUE,
		    email_on_job_rejection = TRUE,
		    email_on_job_accepted = TRUE,
		    email_on_profile_view = TRUE,
		    email_on_follow_user = TRUE,
		    email_on_message = TRUE,
		    email_on_admin_alert = TRUE,
		    email_on_billing_update = TRUE,
		    email_on_security_alert = TRUE,
		    email_on_system_maintenance = TRUE,
		    in_app_notifications_enabled = TRUE,
		    push_notifications_enabled = FALSE,
		    updated_at = NOW()
		WHERE user_id = $1
	`

	_, err := config.DB.Exec(ctx, query, userID)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "All notifications enabled",
	})
}
