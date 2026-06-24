package admin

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
