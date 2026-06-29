package notifications

import (
	"database/sql"
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// ActivityType defines the type of user action being logged
type ActivityType string

const (
	// Authentication Activities
	ActivityTypeLogin         ActivityType = "LOGIN"
	ActivityTypeLogout        ActivityType = "LOGOUT"
	ActivityTypeRegister      ActivityType = "REGISTER"
	ActivityTypePasswordReset ActivityType = "PASSWORD_RESET"
	ActivityTypeMFAEnabled    ActivityType = "MFA_ENABLED"
	ActivityTypeMFADisabled   ActivityType = "MFA_DISABLED"

	// Profile Activities
	ActivityTypeProfileUpdate ActivityType = "PROFILE_UPDATE"
	ActivityTypePictureUpload ActivityType = "PICTURE_UPLOAD"
	ActivityTypeSkillsUpdate  ActivityType = "SKILLS_UPDATE"
	ActivityTypeExperienceAdd ActivityType = "EXPERIENCE_ADD"
	ActivityTypeEducationAdd  ActivityType = "EDUCATION_ADD"

	// Job Activities
	ActivityTypeJobCreate          ActivityType = "JOB_CREATE"
	ActivityTypeJobUpdate          ActivityType = "JOB_UPDATE"
	ActivityTypeJobDelete          ActivityType = "JOB_DELETE"
	ActivityTypeJobClose           ActivityType = "JOB_CLOSE"
	ActivityTypeJobApply           ActivityType = "JOB_APPLY"
	ActivityTypeJobApplicationRead ActivityType = "JOB_APPLICATION_READ"

	// User Interactions
	ActivityTypeFollowUser     ActivityType = "FOLLOW_USER"
	ActivityTypeUnfollowUser   ActivityType = "UNFOLLOW_USER"
	ActivityTypeProfileView    ActivityType = "PROFILE_VIEW"
	ActivityTypeSendMessage    ActivityType = "SEND_MESSAGE"
	ActivityTypeMessageSend    ActivityType = "MESSAGE_SEND"
	ActivityTypeJobSearch      ActivityType = "JOB_SEARCH"
	ActivityTypeJobViewDetails ActivityType = "JOB_VIEW_DETAILS"

	// Feed & Social Activities
	ActivityTypeCreatePost  ActivityType = "CREATE_POST"
	ActivityTypeUpdatePost  ActivityType = "UPDATE_POST"
	ActivityTypeDeletePost  ActivityType = "DELETE_POST"
	ActivityTypeLikePost    ActivityType = "LIKE_POST"
	ActivityTypeCommentPost ActivityType = "COMMENT_POST"

	// Billing Activities
	ActivityTypeUpgradePlan        ActivityType = "UPGRADE_PLAN"
	ActivityTypeDowngradePlan      ActivityType = "DOWNGRADE_PLAN"
	ActivityTypeSubscriptionChange ActivityType = "SUBSCRIPTION_CHANGE"
	ActivityTypeBillingUpdate      ActivityType = "BILLING_UPDATE"
	ActivityTypePaymentMade        ActivityType = "PAYMENT_MADE"
	ActivityTypePaymentFailed      ActivityType = "PAYMENT_FAILED"
	ActivityTypeCancelPlan         ActivityType = "CANCEL_PLAN"

	// Security Activities
	ActivityTypeUnauthorizedAttempt ActivityType = "UNAUTHORIZED_ATTEMPT"
	ActivityTypeSuspiciousActivity  ActivityType = "SUSPICIOUS_ACTIVITY"
	ActivityTypeIPChange            ActivityType = "IP_CHANGE"
	ActivityTypeDeviceLogin         ActivityType = "DEVICE_LOGIN"

	// Admin Activities
	ActivityTypeAdminLogin      ActivityType = "ADMIN_LOGIN"
	ActivityTypeAdminAction     ActivityType = "ADMIN_ACTION"
	ActivityTypeUserModeration  ActivityType = "USER_MODERATION"
	ActivityTypeJobModeration   ActivityType = "JOB_MODERATION"
	ActivityTypeReportHandle    ActivityType = "REPORT_HANDLE"
	ActivityTypeReportGenerated ActivityType = "REPORT_GENERATED"
	ActivityTypeDataExport      ActivityType = "DATA_EXPORT"
)

// ActivityStatus defines the status of an activity
type ActivityStatus string

const (
	ActivityStatusSuccess ActivityStatus = "success"
	ActivityStatusFailure ActivityStatus = "failure"
	ActivityStatusPending ActivityStatus = "pending"
)

// ActivityLog represents a logged user action
type ActivityLog struct {
	ID           uuid.UUID      `json:"id"`
	UserID       uuid.UUID      `json:"userId"`
	Type         ActivityType   `json:"type"`
	Status       ActivityStatus `json:"status"`
	Description  string         `json:"description"`
	IPAddress    string         `json:"ipAddress"`
	UserAgent    string         `json:"userAgent"`
	ResourceType *string        `json:"resourceType,omitempty"` // e.g., "job", "profile", "user"
	ResourceID   *uuid.UUID     `json:"resourceId,omitempty"`   // ID of the resource affected
	OldValues    sql.NullString `json:"oldValues,omitempty"`    // JSON of old values (for updates)
	NewValues    sql.NullString `json:"newValues,omitempty"`    // JSON of new values
	Metadata     sql.NullString `json:"metadata,omitempty"`     // Additional context as JSON
	ErrorMessage sql.NullString `json:"errorMessage,omitempty"` // If status is failure
	DurationMs   *int64         `json:"durationMs,omitempty"`   // Operation duration
	CreatedAt    time.Time      `json:"createdAt"`
}

// ActivityLogResponse is the response format for activity logs
type ActivityLogResponse struct {
	ID           uuid.UUID      `json:"id"`
	Type         ActivityType   `json:"type"`
	Status       ActivityStatus `json:"status"`
	Description  string         `json:"description"`
	ResourceType *string        `json:"resourceType,omitempty"`
	ResourceID   *uuid.UUID     `json:"resourceId,omitempty"`
	CreatedAt    time.Time      `json:"createdAt"`
}

// ActivityLogSummary provides daily statistics
type ActivityLogSummary struct {
	Date              time.Time      `json:"date"`
	TotalActivities   int            `json:"totalActivities"`
	SuccessfulActions int            `json:"successfulActions"`
	FailedActions     int            `json:"failedActions"`
	UniqueUsers       int            `json:"uniqueUsers"`
	TopActivities     map[string]int `json:"topActivities"`
}

// AuditLog represents the audit trail for admin actions
type AuditLog struct {
	ID           uuid.UUID      `json:"id"`
	AdminUserID  uuid.UUID      `json:"adminUserId"`
	ActionType   string         `json:"actionType"`
	TargetUserID *uuid.UUID     `json:"targetUserId,omitempty"`
	TargetType   string         `json:"targetType"` // e.g., "user", "job", "company"
	TargetID     uuid.UUID      `json:"targetId"`
	Changes      sql.NullString `json:"changes,omitempty"` // JSON of what changed
	Reason       string         `json:"reason"`
	IPAddress    string         `json:"ipAddress"`
	Status       ActivityStatus `json:"status"`
	CreatedAt    time.Time      `json:"createdAt"`
}

// LogActivityInput is used for creating activity logs
type LogActivityInput struct {
	UserID      uuid.UUID      `json:"-"`
	Type        ActivityType   `json:"type" binding:"required"`
	Status      ActivityStatus `json:"status" binding:"required"`
	Description string         `json:"description" binding:"required,max=500"`
	IPAddress   string         `json:"-"`
	UserAgent   string         `json:"-"`

	// Resource tracking
	ResourceType *string    `json:"resourceType" binding:"omitempty,max=50"`
	ResourceID   *uuid.UUID `json:"resourceId"`

	// JSON-friendly fields for structured logging
	OldValues json.RawMessage `json:"oldValues,omitempty"`
	NewValues json.RawMessage `json:"newValues,omitempty"`

	// Metadata is now json.RawMessage to support structured objects like payment details
	Metadata json.RawMessage `json:"metadata,omitempty"`

	ErrorMessage *string `json:"errorMessage" binding:"omitempty,max=1000"`
	DurationMs   *int64  `json:"durationMs"`
}

// LogAuditInput is used for audit logging
type LogAuditInput struct {
	AdminUserID  uuid.UUID      `json:"-"`
	ActionType   string         `json:"actionType" binding:"required,max=100"`
	TargetUserID *uuid.UUID     `json:"targetUserId"`
	TargetType   string         `json:"targetType" binding:"required,max=50"`
	TargetID     uuid.UUID      `json:"targetId" binding:"required"`
	Changes      *string        `json:"changes" binding:"omitempty,max=10000"`
	Reason       string         `json:"reason" binding:"required,max=500"`
	IPAddress    string         `json:"-"`
	Status       ActivityStatus `json:"status" binding:"required"`
}

// GetActivityLogsFilter provides filtering options
type GetActivityLogsFilter struct {
	UserID     *uuid.UUID      `form:"userId"`
	Type       *ActivityType   `form:"type"`
	Status     *ActivityStatus `form:"status"`
	StartDate  *time.Time      `form:"startDate"`
	EndDate    *time.Time      `form:"endDate"`
	ResourceID *uuid.UUID      `form:"resourceId"`
	Limit      int             `form:"limit" binding:"omitempty,max=1000"`
	Offset     int             `form:"offset" binding:"omitempty,min=0"`
}
