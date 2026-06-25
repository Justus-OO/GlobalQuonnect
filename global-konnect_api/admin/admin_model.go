package admin

import (
	"encoding/json"
	"time"
)

type UserStatus string

const (
	UserStatusActive    UserStatus = "Active"
	UserStatusPending   UserStatus = "Pending"
	UserStatusSuspended UserStatus = "Suspended"
)

type UserRole string

const (
	UserRoleCandidate UserRole = "Candidate"
	UserRoleEmployer  UserRole = "Employer"
	UserRoleAdmin     UserRole = "Admin"
)

type AdminUserStats struct {
	Applications  *int `json:"applications,omitempty"`
	JobsPosted    *int `json:"jobsPosted,omitempty"`
	AIGenerations int  `json:"aiGenerations"`
}

type AdminUser struct {
	ID        string         `json:"id"`
	Name      string         `json:"name"`
	Email     string         `json:"email"`
	Role      UserRole       `json:"role"`
	Status    UserStatus     `json:"status"`
	Location  string         `json:"location"`
	JoinDate  string         `json:"joinDate"`
	LastLogin string         `json:"lastLogin"`
	Phone     string         `json:"phone"`
	Stats     AdminUserStats `json:"stats"`
}

type AdminUsersMetrics struct {
	Total      int `json:"total"`
	Candidates int `json:"candidates"`
	Employers  int `json:"employers"`
	Suspended  int `json:"suspended"`
}

type AdminUsersResponse struct {
	Users   []AdminUser       `json:"users"`
	Metrics AdminUsersMetrics `json:"metrics"`
	Filters map[string]string `json:"filters,omitempty"`
}

type CreateAdminUserInput struct {
	Name     string   `json:"name" binding:"required"`
	Email    string   `json:"email" binding:"required,email"`
	Role     UserRole `json:"role" binding:"required"`
	Phone    string   `json:"phone"`
	Location string   `json:"location"`
}

type UpdateAdminUserInput struct {
	Name     *string     `json:"name"`
	Email    *string     `json:"email"`
	Role     *UserRole   `json:"role"`
	Status   *UserStatus `json:"status"`
	Phone    *string     `json:"phone"`
	Location *string     `json:"location"`
}

type BulkUserActionInput struct {
	IDs    []string `json:"ids" binding:"required"`
	Action string   `json:"action" binding:"required"`
}

type AdminSystemJob struct {
	ID           string          `json:"id"`
	SystemReqId  string          `json:"systemReqId"`
	Title        string          `json:"title"`
	Department   string          `json:"department"`
	Owner        string          `json:"owner"`
	Status       string          `json:"status"`
	Compliance   json.RawMessage `json:"compliance"` // Uses RawMessage to match UI structure seamlessly
	ApiSync      json.RawMessage `json:"apiSync"`    // Uses RawMessage to pass dynamic API states
	AnomalyScore int             `json:"anomalyScore"`
	CreatedAt    time.Time       `json:"createdAt"`
	ExpiresAt    time.Time       `json:"expiresAt"`
	DataRegion   string          `json:"dataRegion"`
	LastAuditAt  time.Time       `json:"lastAuditAt"`
}

// SystemActionPayload handles the bulk commands from the UI Ribbon
type SystemActionPayload struct {
	JobIDs []string `json:"jobIds" binding:"required"`
	Action string   `json:"action" binding:"required"` // "Approve", "Quarantine", "Retry Sync", "Purge"
}

// JobConfigUpdatePayload handles the "Commit State" button from the Side Drawer
type JobConfigUpdatePayload struct {
	SystemReqId string `json:"systemReqId"`
	DataRegion  string `json:"dataRegion"`
	Owner       string `json:"owner"`
}
