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
