package notifications

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/mailer"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// NotificationService handles all notification-related operations
type NotificationService struct {
	db *pgx.Conn
}

// NewNotificationService creates a new notification service
func NewNotificationService() *NotificationService {
	return &NotificationService{
		db: nil, // Will use config.DB directly
	}
}

// SendNotificationWithEmail sends a notification and optionally triggers an email
// SECURITY: Must be called internally only, with validated inputs
func SendNotificationWithEmail(ctx context.Context, notifID uuid.UUID, userID uuid.UUID, templateSlug string, templateData interface{}, shouldEmail bool) error {
	// Get user email
	var userEmail string
	err := config.DB.QueryRow(ctx, `SELECT email FROM users WHERE id = $1`, userID).Scan(&userEmail)
	if err != nil {
		return fmt.Errorf("failed to fetch user email: %w", err)
	}

	// Check user preferences
	var prefs NotificationPreference
	err = config.DB.QueryRow(ctx, `
		SELECT email_on_job_application, email_on_job_rejection, email_on_job_accepted,
		       email_on_profile_view, email_on_follow_user, email_on_message,
		       email_on_admin_alert, email_on_billing_update, email_on_security_alert,
		       email_on_system_maintenance, quiet_hours_start, quiet_hours_end
		FROM notification_preferences WHERE user_id = $1
	`, userID).Scan(
		&prefs.EmailOnJobApplication, &prefs.EmailOnJobRejection, &prefs.EmailOnJobAccepted,
		&prefs.EmailOnProfileView, &prefs.EmailOnFollowUser, &prefs.EmailOnMessage,
		&prefs.EmailOnAdminAlert, &prefs.EmailOnBillingUpdate, &prefs.EmailOnSecurityAlert,
		&prefs.EmailOnSystemMaintenance, &prefs.QuietHoursStart, &prefs.QuietHoursEnd,
	)

	// If no preference found, create default
	if err != nil {
		prefs = getDefaultPreferences()
	}

	// Check quiet hours
	now := time.Now()
	if prefs.QuietHoursStart != nil && prefs.QuietHoursEnd != nil {
		currentHour := now.Hour()
		if *prefs.QuietHoursStart < *prefs.QuietHoursEnd {
			if currentHour >= *prefs.QuietHoursStart && currentHour < *prefs.QuietHoursEnd {
				shouldEmail = false
			}
		} else if *prefs.QuietHoursStart > *prefs.QuietHoursEnd {
			if currentHour >= *prefs.QuietHoursStart || currentHour < *prefs.QuietHoursEnd {
				shouldEmail = false
			}
		}
	}

	// Check notification type-specific preferences
	if shouldEmail && templateSlug != "" {
		shouldEmail = checkNotificationPreference(templateSlug, prefs)
	}

	// Queue email for sending if needed
	if shouldEmail {
		if err := queueEmailNotification(ctx, notifID, userID, userEmail, templateSlug, templateData); err != nil {
			log.Printf("Failed to queue email notification: %v", err)
			// Don't fail the entire operation if email queueing fails
		}
	}

	return nil
}

// queueEmailNotification adds an email to the notification delivery queue
func queueEmailNotification(ctx context.Context, notifID uuid.UUID, userID uuid.UUID, email string, templateSlug string, templateData interface{}) error {
	queueID := uuid.New()

	// Serialize template data to JSON
	dataJSON, err := json.Marshal(templateData)
	if err != nil {
		return fmt.Errorf("failed to serialize template data: %w", err)
	}

	query := `
		INSERT INTO notification_delivery_queue (
			id, notification_id, user_id, recipient_email, status, template_slug, template_data, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
	`

	_, err = config.DB.Exec(ctx, query, queueID, notifID, userID, email, "pending", templateSlug, dataJSON)
	if err != nil {
		return fmt.Errorf("failed to queue notification for delivery: %w", err)
	}

	return nil
}

// ProcessEmailQueue processes pending emails from the notification queue
// This should be called periodically by a background worker
func ProcessEmailQueue(ctx context.Context, batchSize int) error {
	// Get pending emails
	rows, err := config.DB.Query(ctx, `
		SELECT id, recipient_email, template_slug, template_data, retry_count, max_retries
		FROM notification_delivery_queue
		WHERE status = 'pending' AND retry_count < max_retries
		ORDER BY created_at ASC
		LIMIT $1
	`, batchSize)

	if err != nil {
		return fmt.Errorf("failed to fetch pending emails: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var queueID, recipientEmail, templateSlug string
		var templateDataJSON []byte
		var retryCount, maxRetries int

		if err := rows.Scan(&queueID, &recipientEmail, &templateSlug, &templateDataJSON, &retryCount, &maxRetries); err != nil {
			log.Printf("Error scanning queue row: %v", err)
			continue
		}

		// Parse template data
		var templateData interface{}
		if err := json.Unmarshal(templateDataJSON, &templateData); err != nil {
			log.Printf("Error parsing template data: %v", err)
			updateQueueStatus(ctx, queueID, "failed", fmt.Sprintf("Invalid template data: %v", err))
			continue
		}

		// Send email
		if err := mailer.SendTemplateEmail([]string{recipientEmail}, templateSlug, templateData); err != nil {
			log.Printf("Failed to send email (attempt %d/%d): %v", retryCount+1, maxRetries, err)
			updateQueueRetry(ctx, queueID, retryCount+1, maxRetries, err.Error())
		} else {
			updateQueueStatus(ctx, queueID, "sent", "")
		}
	}

	return nil
}

// updateQueueStatus updates the delivery status of a queued email
func updateQueueStatus(ctx context.Context, queueID string, status string, errorMsg string) {
	query := `UPDATE notification_delivery_queue SET status = $1, updated_at = NOW()`
	args := []interface{}{status}

	if errorMsg != "" {
		query += `, error_message = $2`
		args = append(args, errorMsg)
		if status == "failed" {
			query += `, failed_at = NOW()`
		} else if status == "sent" {
			query += `, sent_at = NOW()`
		}
	}

	query += ` WHERE id = $` + fmt.Sprintf("%d", len(args)+1)
	args = append(args, queueID)

	_, _ = config.DB.Exec(ctx, query, args...)
}

// updateQueueRetry updates retry count for a failed email
func updateQueueRetry(ctx context.Context, queueID string, retryCount int, maxRetries int, errorMsg string) {
	var status string
	if retryCount >= maxRetries {
		status = "failed"
	} else {
		status = "pending"
	}

	query := `
		UPDATE notification_delivery_queue
		SET retry_count = $1, status = $2, error_message = $3, updated_at = NOW()
		WHERE id = $4
	`

	_, _ = config.DB.Exec(ctx, query, retryCount, status, errorMsg, queueID)
}

// checkNotificationPreference checks if a notification type should be sent based on user preferences
func checkNotificationPreference(templateSlug string, prefs NotificationPreference) bool {
	switch templateSlug {
	case "job_application":
		return prefs.EmailOnJobApplication
	case "job_rejection":
		return prefs.EmailOnJobRejection
	case "job_accepted":
		return prefs.EmailOnJobAccepted
	case "profile_view":
		return prefs.EmailOnProfileView
	case "follow_user":
		return prefs.EmailOnFollowUser
	case "message":
		return prefs.EmailOnMessage
	case "admin_alert":
		return prefs.EmailOnAdminAlert
	case "billing_update":
		return prefs.EmailOnBillingUpdate
	case "security_alert":
		return prefs.EmailOnSecurityAlert
	case "system_maintenance":
		return prefs.EmailOnSystemMaintenance
	default:
		return true
	}
}

// getDefaultPreferences returns default notification preferences
func getDefaultPreferences() NotificationPreference {
	return NotificationPreference{
		EmailOnJobApplication:     true,
		EmailOnJobRejection:       true,
		EmailOnJobAccepted:        true,
		EmailOnProfileView:        true,
		EmailOnFollowUser:         false,
		EmailOnMessage:            true,
		EmailOnAdminAlert:         true,
		EmailOnBillingUpdate:      true,
		EmailOnSecurityAlert:      true,
		EmailOnSystemMaintenance:  false,
		InAppNotificationsEnabled: true,
		PushNotificationsEnabled:  false,
		DigestFrequency:           "instant",
	}
}

// InitializeUserNotificationPreferences creates default preferences for new users
func InitializeUserNotificationPreferences(ctx context.Context, userID uuid.UUID) error {
	prefID := uuid.New()
	prefs := getDefaultPreferences()

	query := `
		INSERT INTO notification_preferences (
			id, user_id, email_on_job_application, email_on_job_rejection,
			email_on_job_accepted, email_on_profile_view, email_on_follow_user,
			email_on_message, email_on_admin_alert, email_on_billing_update,
			email_on_security_alert, email_on_system_maintenance,
			in_app_notifications_enabled, push_notifications_enabled,
			digest_frequency, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW())
	`

	_, err := config.DB.Exec(ctx, query,
		prefID, userID,
		prefs.EmailOnJobApplication, prefs.EmailOnJobRejection,
		prefs.EmailOnJobAccepted, prefs.EmailOnProfileView, prefs.EmailOnFollowUser,
		prefs.EmailOnMessage, prefs.EmailOnAdminAlert, prefs.EmailOnBillingUpdate,
		prefs.EmailOnSecurityAlert, prefs.EmailOnSystemMaintenance,
		prefs.InAppNotificationsEnabled, prefs.PushNotificationsEnabled,
		prefs.DigestFrequency,
	)

	if err != nil {
		return fmt.Errorf("failed to initialize notification preferences: %w", err)
	}

	return nil
}

// IsValidNotificationType validates if a notification type is allowed
func IsValidNotificationType(nType string) bool {
	validTypes := map[string]bool{
		string(NotificationTypeJobApplication):    true,
		string(NotificationTypeJobRejection):      true,
		string(NotificationTypeJobAccepted):       true,
		string(NotificationTypeProfileView):       true,
		string(NotificationTypeFollowUser):        true,
		string(NotificationTypeMessage):           true,
		string(NotificationTypeAdminAlert):        true,
		string(NotificationTypeBillingUpdate):     true,
		string(NotificationTypeSecurityAlert):     true,
		string(NotificationTypeSystemMaintenance): true,
		string(NotificationTypeUrgent):            true,
	}
	return validTypes[nType]
}

// IsValidActivityType validates if an activity type is allowed
func IsValidActivityType(aType string) bool {
	validTypes := map[string]bool{
		string(ActivityTypeLogin):               true,
		string(ActivityTypeLogout):              true,
		string(ActivityTypeRegister):            true,
		string(ActivityTypePasswordReset):       true,
		string(ActivityTypeProfileUpdate):       true,
		string(ActivityTypeJobApply):            true,
		string(ActivityTypeFollowUser):          true,
		string(ActivityTypeUnfollowUser):        true,
		string(ActivityTypeSendMessage):         true,
		string(ActivityTypeUpgradePlan):         true,
		string(ActivityTypeUnauthorizedAttempt): true,
		string(ActivityTypeSuspiciousActivity):  true,
		string(ActivityTypeAdminAction):         true,
	}
	return validTypes[aType]
}

// SanitizeNotificationInput sanitizes and validates notification input
func SanitizeNotificationInput(input *CreateNotificationInput) error {
	if input.Title == "" || len(input.Title) > 200 {
		return errors.New("title must be between 1 and 200 characters")
	}

	if input.Message == "" || len(input.Message) > 1000 {
		return errors.New("message must be between 1 and 1000 characters")
	}

	if input.Description != nil && len(*input.Description) > 2000 {
		return errors.New("description must not exceed 2000 characters")
	}

	if !IsValidNotificationType(string(input.Type)) {
		return errors.New("invalid notification type")
	}

	if !IsValidActivityType(string(input.Priority)) {
		// Priority validation is different - it's not an activity type
		validPriorities := map[string]bool{
			string(PriorityLow):    true,
			string(PriorityNormal): true,
			string(PriorityHigh):   true,
			string(PriorityUrgent): true,
		}
		if !validPriorities[string(input.Priority)] {
			return errors.New("invalid priority level")
		}
	}

	return nil
}

// TruncateString truncates a string to max length with ellipsis
func TruncateString(s string, maxLength int) string {
	if len(s) <= maxLength {
		return s
	}
	var buf bytes.Buffer
	buf.WriteString(s[:maxLength-3])
	buf.WriteString("...")
	return buf.String()
}

// BuildNotificationURL constructs a notification action URL
func BuildNotificationURL(baseURL string, entityType string, entityID uuid.UUID) string {
	switch entityType {
	case "job":
		return fmt.Sprintf("%s/jobs/%s", baseURL, entityID)
	case "profile":
		return fmt.Sprintf("%s/profile/%s", baseURL, entityID)
	case "application":
		return fmt.Sprintf("%s/applications/%s", baseURL, entityID)
	case "message":
		return fmt.Sprintf("%s/messages/%s", baseURL, entityID)
	default:
		return ""
	}
}
