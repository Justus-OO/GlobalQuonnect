package profile

import (
	"encoding/json"

	"github.com/google/uuid"
)

// Profile maps perfectly to your React INITIAL_PROFILE state
type Profile struct {
	UserID     uuid.UUID       `json:"-"`    // Hidden from frontend
	Name       string          `json:"name"` // Fetched from users table
	Headline   string          `json:"headline"`
	Location   string          `json:"location"`
	About      string          `json:"about"`
	Skills     json.RawMessage `json:"skills"`
	Experience json.RawMessage `json:"experience"`
	Education  json.RawMessage `json:"education"`
	Links      json.RawMessage `json:"links"`
	Views      int             `json:"views"`
	ATSMatches int             `json:"ats_matches"`
}
type UpdateProfileInput struct {
	Name       *string          `json:"name" binding:"omitempty,max=100"`
	Headline   *string          `json:"headline" binding:"omitempty,max=100"`
	Location   *string          `json:"location" binding:"omitempty,max=100"`
	About      *string          `json:"about" binding:"omitempty,max=1000"`
	Skills     *json.RawMessage `json:"skills" binding:"omitempty"`
	Experience *json.RawMessage `json:"experience" binding:"omitempty"`
	Education  *json.RawMessage `json:"education" binding:"omitempty"`
	Links      *json.RawMessage `json:"links" binding:"omitempty"`
}
