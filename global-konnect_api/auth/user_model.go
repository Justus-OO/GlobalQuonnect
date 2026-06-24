package auth

import (
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

type User struct {
	// Identity
	ID              uuid.UUID  `json:"id"`
	Email           string     `json:"email"`
	PasswordHash    *string    `json:"-"`
	FullName        string     `json:"fullName"`
	CompanyID       *uuid.UUID `json:"companyId,omitempty"`
	Role            string     `json:"role"`
	Provider        string     `json:"provider"`
	ProviderID      *string    `json:"-"`
	ProfilePicture  string     `json:"profilePicture"`
	IsEmailVerified bool       `json:"isEmailVerified"`
	CreatedAt       time.Time  `json:"createdAt"`
	LastLoginAt     time.Time  `json:"lastLoginAt"`

	EmailVerificationCode    *string    `json:"-"`
	EmailVerificationExpires *time.Time `json:"-"`
	ResetPasswordToken       *string    `json:"-"`
	ResetPasswordExpires     *time.Time `json:"-"`
	IsMfaEnabled             bool       `json:"isMfaEnabled"`
}

type UserClaims struct {
	UserID    uuid.UUID  `json:"userId"`
	CompanyID *uuid.UUID `json:"companyId,omitempty"`
	Role      string     `json:"role"`
	jwt.RegisteredClaims
}
