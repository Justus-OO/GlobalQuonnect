package auth

import (
	"time"

	"github.com/google/uuid"
)

type User struct {
	ID              uuid.UUID `json:"id"`
	Email           string    `json:"email"`
	PasswordHash    *string   `json:"-"`
	FullName        string    `json:"full_name"`
	Role            string    `json:"role"`
	Provider        string    `json:"provider"`
	ProviderID      *string   `json:"-"`
	ProfilePicture  string    `json:"profile_picture"`
	IsEmailVerified bool      `json:"is_email_verified"`
	CreatedAt       time.Time `json:"created_at"`
}
