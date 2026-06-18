package auth

import (
	"time"

	"github.com/google/uuid"
)

type User struct {
	// Identity
	ID              uuid.UUID `json:"id"`
	Email           string    `json:"email"`
	PasswordHash    *string   `json:"-"`
	FullName        string    `json:"fullName"`
	CompanyID       uuid.UUID `json:"companyId"`
	Role            string    `json:"role"`
	Provider        string    `json:"provider"`
	ProviderID      *string   `json:"-"`
	ProfilePicture  string    `json:"profilePicture"`
	IsEmailVerified bool      `json:"isEmailVerified"`
	CreatedAt       time.Time `json:"createdAt"`
	LastLoginAt     time.Time `json:"lastLoginAt"`
	IsMfaEnabled    bool      `json:"isMfaEnabled"`
}

type UserClaims struct {
	UserID    uuid.UUID `json:"userId"`
	CompanyID uuid.UUID `json:"companyId"`
	Role      string    `json:"role"`
}
