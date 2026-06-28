package notifications

import (
	"context"
	"fmt"

	"global-konnect-api/config"
)

// InitNotificationSchema creates all required tables and indexes for the notification system
func InitNotificationSchema() error {
	ctx := context.Background()

	// 1. Notifications table
	if _, err := config.DB.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS notifications (
			id UUID PRIMARY KEY,
			user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			type TEXT NOT NULL,
			priority TEXT NOT NULL DEFAULT 'normal',
			title TEXT NOT NULL,
			message TEXT NOT NULL,
			description TEXT,
			channel TEXT NOT NULL DEFAULT 'in_app',
			related_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
			related_entity_id UUID,
			entity_type TEXT,
			action_url TEXT,
			metadata JSONB,
			is_read BOOLEAN NOT NULL DEFAULT FALSE,
			read_at TIMESTAMPTZ,
			is_actioned BOOLEAN NOT NULL DEFAULT FALSE,
			actioned_at TIMESTAMPTZ,
			email_sent BOOLEAN NOT NULL DEFAULT FALSE,
			email_sent_at TIMESTAMPTZ,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			expires_at TIMESTAMPTZ,
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`); err != nil {
		return fmt.Errorf("failed to create notifications table: %w", err)
	}

	// 2. Create indexes for notifications
	indexes := []string{
		`CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC)`,
		`CREATE INDEX IF NOT EXISTS idx_notifications_user_is_read ON notifications(user_id, is_read)`,
		`CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type)`,
		`CREATE INDEX IF NOT EXISTS idx_notifications_priority ON notifications(priority)`,
		`CREATE INDEX IF NOT EXISTS idx_notifications_expires_at ON notifications(expires_at) WHERE expires_at IS NOT NULL`,
		`CREATE INDEX IF NOT EXISTS idx_notifications_related_user ON notifications(related_user_id)`,
	}

	for _, idx := range indexes {
		if _, err := config.DB.Exec(ctx, idx); err != nil {
			return fmt.Errorf("failed to create index: %w", err)
		}
	}

	// 3. Notification preferences table
	if _, err := config.DB.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS notification_preferences (
			id UUID PRIMARY KEY,
			user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
			email_on_job_application BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_job_rejection BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_job_accepted BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_profile_view BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_follow_user BOOLEAN NOT NULL DEFAULT FALSE,
			email_on_message BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_admin_alert BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_billing_update BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_security_alert BOOLEAN NOT NULL DEFAULT TRUE,
			email_on_system_maintenance BOOLEAN NOT NULL DEFAULT FALSE,
			in_app_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
			push_notifications_enabled BOOLEAN NOT NULL DEFAULT FALSE,
			quiet_hours_start INTEGER CHECK (quiet_hours_start >= 0 AND quiet_hours_start <= 23),
			quiet_hours_end INTEGER CHECK (quiet_hours_end >= 0 AND quiet_hours_end <= 23),
			digest_frequency TEXT NOT NULL DEFAULT 'instant',
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`); err != nil {
		return fmt.Errorf("failed to create notification_preferences table: %w", err)
	}

	// 4. Activity logs table
	if _, err := config.DB.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS activity_logs (
			id UUID PRIMARY KEY,
			user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			type TEXT NOT NULL,
			status TEXT NOT NULL,
			description TEXT NOT NULL,
			ip_address INET NOT NULL,
			user_agent TEXT,
			resource_type TEXT,
			resource_id UUID,
			old_values JSONB,
			new_values JSONB,
			metadata JSONB,
			error_message TEXT,
			duration_ms BIGINT,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`); err != nil {
		return fmt.Errorf("failed to create activity_logs table: %w", err)
	}

	// 5. Create indexes for activity logs
	activityIndexes := []string{
		`CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON activity_logs(user_id, created_at DESC)`,
		`CREATE INDEX IF NOT EXISTS idx_activity_logs_type ON activity_logs(type)`,
		`CREATE INDEX IF NOT EXISTS idx_activity_logs_resource ON activity_logs(resource_type, resource_id)`,
		`CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC)`,
		`CREATE INDEX IF NOT EXISTS idx_activity_logs_ip ON activity_logs(ip_address)`,
		`CREATE INDEX IF NOT EXISTS idx_activity_logs_status ON activity_logs(status)`,
	}

	for _, idx := range activityIndexes {
		if _, err := config.DB.Exec(ctx, idx); err != nil {
			return fmt.Errorf("failed to create activity log index: %w", err)
		}
	}

	// 6. Audit logs table (for admin actions)
	if _, err := config.DB.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS audit_logs (
			id UUID PRIMARY KEY,
			admin_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			action_type TEXT NOT NULL,
			target_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
			target_type TEXT NOT NULL,
			target_id UUID NOT NULL,
			changes JSONB,
			reason TEXT NOT NULL,
			ip_address INET NOT NULL,
			status TEXT NOT NULL,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`); err != nil {
		return fmt.Errorf("failed to create audit_logs table: %w", err)
	}

	// 7. Create indexes for audit logs
	auditIndexes := []string{
		`CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_user ON audit_logs(admin_user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_audit_logs_target_user ON audit_logs(target_user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON audit_logs(target_type, target_id)`,
		`CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC)`,
		`CREATE INDEX IF NOT EXISTS idx_audit_logs_action_type ON audit_logs(action_type)`,
	}

	for _, idx := range auditIndexes {
		if _, err := config.DB.Exec(ctx, idx); err != nil {
			return fmt.Errorf("failed to create audit log index: %w", err)
		}
	}

	// 8. Notification delivery queue (for reliable email sending)
	if _, err := config.DB.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS notification_delivery_queue (
			id UUID PRIMARY KEY,
			notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
			user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			recipient_email TEXT NOT NULL,
			status TEXT NOT NULL DEFAULT 'pending',
			retry_count INTEGER NOT NULL DEFAULT 0,
			max_retries INTEGER NOT NULL DEFAULT 3,
			template_slug TEXT,
			template_data JSONB,
			sent_at TIMESTAMPTZ,
			failed_at TIMESTAMPTZ,
			error_message TEXT,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`); err != nil {
		return fmt.Errorf("failed to create notification_delivery_queue table: %w", err)
	}

	// 9. Create indexes for notification delivery queue
	queueIndexes := []string{
		`CREATE INDEX IF NOT EXISTS idx_notification_queue_status ON notification_delivery_queue(status)`,
		`CREATE INDEX IF NOT EXISTS idx_notification_queue_user ON notification_delivery_queue(user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_notification_queue_created ON notification_delivery_queue(created_at)`,
		`CREATE INDEX IF NOT EXISTS idx_notification_queue_retry ON notification_delivery_queue(status, retry_count, created_at) WHERE status = 'pending'`,
	}

	for _, idx := range queueIndexes {
		if _, err := config.DB.Exec(ctx, idx); err != nil {
			return fmt.Errorf("failed to create delivery queue index: %w", err)
		}
	}

	// 10. Notification read receipts table (optional, for analytics)
	if _, err := config.DB.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS notification_analytics (
			id UUID PRIMARY KEY,
			user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
			action TEXT NOT NULL,
			read_at TIMESTAMPTZ,
			clicked_at TIMESTAMPTZ,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`); err != nil {
		return fmt.Errorf("failed to create notification_analytics table: %w", err)
	}

	// 11. Create indexes for notification analytics
	analyticsIndexes := []string{
		`CREATE INDEX IF NOT EXISTS idx_notification_analytics_user ON notification_analytics(user_id)`,
		`CREATE INDEX IF NOT EXISTS idx_notification_analytics_notification ON notification_analytics(notification_id)`,
		`CREATE INDEX IF NOT EXISTS idx_notification_analytics_action ON notification_analytics(action)`,
	}

	for _, idx := range analyticsIndexes {
		if _, err := config.DB.Exec(ctx, idx); err != nil {
			return fmt.Errorf("failed to create analytics index: %w", err)
		}
	}

	fmt.Println("✓ Notification schema initialized successfully")
	return nil
}

// CleanupExpiredNotifications removes notifications that have passed their expiration date
// This should be called periodically (e.g., by a background worker)
func CleanupExpiredNotifications(ctx context.Context) error {
	result, err := config.DB.Exec(ctx, `
		DELETE FROM notifications 
		WHERE expires_at IS NOT NULL AND expires_at < NOW()
	`)
	if err != nil {
		return fmt.Errorf("failed to cleanup expired notifications: %w", err)
	}

	rowsAffected := result.RowsAffected()
	if rowsAffected > 0 {
		fmt.Printf("Cleaned up %d expired notifications\n", rowsAffected)
	}

	return nil
}

// ArchiveOldActivityLogs archives activity logs older than specified days (default: 90 days)
// For production, consider moving to a separate archive table
func ArchiveOldActivityLogs(ctx context.Context, daysOld int) error {
	if daysOld < 30 {
		daysOld = 30 // Minimum 30 days retention
	}

	result, err := config.DB.Exec(ctx, `
		DELETE FROM activity_logs
		WHERE created_at < NOW() - INTERVAL '1 day' * $1
	`, daysOld)
	if err != nil {
		return fmt.Errorf("failed to archive activity logs: %w", err)
	}

	rowsAffected := result.RowsAffected()
	if rowsAffected > 0 {
		fmt.Printf("Archived %d old activity logs\n", rowsAffected)
	}

	return nil
}
