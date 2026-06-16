package applications

import "time"

// ApplicationPayload matches the fields sent from your React ApplyModal form
type ApplicationPayload struct {
	FullName      string `json:"fullName" binding:"required"`
	Email         string `json:"email" binding:"required,email"`
	Phone         string `json:"phone" binding:"required"`
	CoverLetter   string `json:"coverLetter"`
	LeaveVisaToUs bool   `json:"leaveVisaToUs"` // New: Tracks if platform handles visa processing
}

// DbApplication represents the internal job_applications row structure
type DbApplication struct {
	ID                 string    `json:"id"`
	JobID              string    `json:"jobId"`
	UserID             string    `json:"userId"`
	Status             string    `json:"status"`
	AppliedAt          time.Time `json:"appliedAt"`
	UpdatedAt          time.Time `json:"updatedAt"`
	MatchScore         int       `json:"matchScore"`
	Notes              string    `json:"notes"`
	Documents          []string  `json:"documents"`
	Metadata           string    `json:"metadata"`
	ApplicationFeePaid float64   `json:"applicationFeePaid"` // New: Ready for billing integrations
}
