package notifications

import (
	"database/sql"
	"time"

	"github.com/google/uuid"
)

// NotificationType defines the type of notification
type NotificationType string

const (
	// User Action Notifications
	NotificationTypeJobApplication NotificationType = "JOB_APPLICATION"
	NotificationTypeJobRejection   NotificationType = "JOB_REJECTION"
	NotificationTypeJobAccepted    NotificationType = "JOB_ACCEPTED"
	NotificationTypeProfileView    NotificationType = "PROFILE_VIEW"
	NotificationTypeFollowUser     NotificationType = "FOLLOW_USER"
	NotificationTypeMessage        NotificationType = "MESSAGE"

	// Admin/System Notifications
	NotificationTypeAdminAlert        NotificationType = "ADMIN_ALERT"
	NotificationTypeBillingUpdate     NotificationType = "BILLING_UPDATE"
	NotificationTypeSecurityAlert     NotificationType = "SECURITY_ALERT"
	NotificationTypeSystemMaintenance NotificationType = "SYSTEM_MAINTENANCE"

	// Important notifications that should trigger email
	NotificationTypeUrgent NotificationType = "URGENT"
)

// NotificationPriority defines the priority level
type NotificationPriority string

const (
	PriorityLow    NotificationPriority = "low"
	PriorityNormal NotificationPriority = "normal"
	PriorityHigh   NotificationPriority = "high"
	PriorityUrgent NotificationPriority = "urgent"
)

// NotificationChannel defines how the notification is sent
type NotificationChannel string

const (
	ChannelInApp NotificationChannel = "in_app"
	ChannelEmail NotificationChannel = "email"
	ChannelBoth  NotificationChannel = "both"
)

// Notification represents a user notification
type Notification struct {
	ID              uuid.UUID            `json:"id"`
	UserID          uuid.UUID            `json:"userId"`
	Type            NotificationType     `json:"type"`
	Priority        NotificationPriority `json:"priority"`
	Title           string               `json:"title"`
	Message         string               `json:"message"`
	Description     sql.NullString       `json:"description,omitempty"`
	Channel         NotificationChannel  `json:"channel"`
	RelatedUserID   *uuid.UUID           `json:"relatedUserId,omitempty"`   // Who triggered the notification
	RelatedEntityID *uuid.UUID           `json:"relatedEntityId,omitempty"` // What entity (job, profile, etc.)
	EntityType      *string              `json:"entityType,omitempty"`      // Type of entity (job, profile, etc.)
	ActionURL       sql.NullString       `json:"actionUrl,omitempty"`       // URL to take action on notification
	Metadata        sql.NullString       `json:"metadata,omitempty"`        // Additional JSON data
	IsRead          bool                 `json:"isRead"`
	ReadAt          *time.Time           `json:"readAt,omitempty"`
	IsActioned      bool                 `json:"isActioned"`
	ActionedAt      *time.Time           `json:"actionedAt,omitempty"`
	EmailSent       bool                 `json:"emailSent"`
	EmailSentAt     *time.Time           `json:"emailSentAt,omitempty"`
	CreatedAt       time.Time            `json:"createdAt"`
	ExpiresAt       *time.Time           `json:"expiresAt,omitempty"` // Auto-delete after this time
}

// NotificationPreference represents user notification preferences
type NotificationPreference struct {
	ID                        uuid.UUID `json:"id"`
	UserID                    uuid.UUID `json:"userId"`
	EmailOnJobApplication     bool      `json:"emailOnJobApplication"`
	EmailOnJobRejection       bool      `json:"emailOnJobRejection"`
	EmailOnJobAccepted        bool      `json:"emailOnJobAccepted"`
	EmailOnProfileView        bool      `json:"emailOnProfileView"`
	EmailOnFollowUser         bool      `json:"emailOnFollowUser"`
	EmailOnMessage            bool      `json:"emailOnMessage"`
	EmailOnAdminAlert         bool      `json:"emailOnAdminAlert"`
	EmailOnBillingUpdate      bool      `json:"emailOnBillingUpdate"`
	EmailOnSecurityAlert      bool      `json:"emailOnSecurityAlert"`
	EmailOnSystemMaintenance  bool      `json:"emailOnSystemMaintenance"`
	InAppNotificationsEnabled bool      `json:"inAppNotificationsEnabled"`
	PushNotificationsEnabled  bool      `json:"pushNotificationsEnabled"`
	QuietHoursStart           *int      `json:"quietHoursStart,omitempty"` // 0-23 hours
	QuietHoursEnd             *int      `json:"quietHoursEnd,omitempty"`   // 0-23 hours
	DigestFrequency           string    `json:"digestFrequency"`           // instant, daily, weekly, never
	CreatedAt                 time.Time `json:"createdAt"`
	UpdatedAt                 time.Time `json:"updatedAt"`
}

// CreateNotificationInput is used for creating notifications via API
type CreateNotificationInput struct {
	UserID          uuid.UUID            `json:"userId" binding:"required"`
	Type            NotificationType     `json:"type" binding:"required"`
	Priority        NotificationPriority `json:"priority" binding:"required"`
	Title           string               `json:"title" binding:"required,max=200"`
	Message         string               `json:"message" binding:"required,max=1000"`
	Description     *string              `json:"description" binding:"omitempty,max=2000"`
	RelatedUserID   *uuid.UUID           `json:"relatedUserId" binding:"omitempty"`
	RelatedEntityID *uuid.UUID           `json:"relatedEntityId" binding:"omitempty"`
	EntityType      *string              `json:"entityType" binding:"omitempty,max=50"`
	ActionURL       *string              `json:"actionUrl" binding:"omitempty,max=500,url"`
	Metadata        *string              `json:"metadata" binding:"omitempty,max=5000"`
}

// UpdateNotificationPreferenceInput is used for updating notification preferences
type UpdateNotificationPreferenceInput struct {
	EmailOnJobApplication     *bool   `json:"emailOnJobApplication"`
	EmailOnJobRejection       *bool   `json:"emailOnJobRejection"`
	EmailOnJobAccepted        *bool   `json:"emailOnJobAccepted"`
	EmailOnProfileView        *bool   `json:"emailOnProfileView"`
	EmailOnFollowUser         *bool   `json:"emailOnFollowUser"`
	EmailOnMessage            *bool   `json:"emailOnMessage"`
	EmailOnAdminAlert         *bool   `json:"emailOnAdminAlert"`
	EmailOnBillingUpdate      *bool   `json:"emailOnBillingUpdate"`
	EmailOnSecurityAlert      *bool   `json:"emailOnSecurityAlert"`
	EmailOnSystemMaintenance  *bool   `json:"emailOnSystemMaintenance"`
	InAppNotificationsEnabled *bool   `json:"inAppNotificationsEnabled"`
	PushNotificationsEnabled  *bool   `json:"pushNotificationsEnabled"`
	QuietHoursStart           *int    `json:"quietHoursStart" binding:"omitempty,min=0,max=23"`
	QuietHoursEnd             *int    `json:"quietHoursEnd" binding:"omitempty,min=0,max=23"`
	DigestFrequency           *string `json:"digestFrequency" binding:"omitempty,oneof=instant daily weekly never"`
}

// NotificationResponse is the response format for notifications
type NotificationResponse struct {
	ID            uuid.UUID            `json:"id"`
	Type          NotificationType     `json:"type"`
	Priority      NotificationPriority `json:"priority"`
	Title         string               `json:"title"`
	Message       string               `json:"message"`
	Description   *string              `json:"description,omitempty"`
	Channel       NotificationChannel  `json:"channel"`
	RelatedUserID *uuid.UUID           `json:"relatedUserId,omitempty"`
	EntityType    *string              `json:"entityType,omitempty"`
	ActionURL     *string              `json:"actionUrl,omitempty"`
	IsRead        bool                 `json:"isRead"`
	IsActioned    bool                 `json:"isActioned"`
	CreatedAt     time.Time            `json:"createdAt"`
}
