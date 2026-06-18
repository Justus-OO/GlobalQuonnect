package applications

import (
	"encoding/json"
	"time"
)

// ApplicationPayload matches the JSON sent from your React ApplyModal.
// Added flexibility to capture specific recruiter-facing fields.
type ApplicationPayload struct {
	CvText            string `json:"cvText"`
	CoverLetter       string `json:"coverLetter"`
	ClTone            string `json:"clTone"`
	Linkedin          string `json:"linkedin"`
	Github            string `json:"github"`
	Portfolio         string `json:"portfolio"`
	SalaryExpectation string `json:"salaryExpectation"`
	WorkModel         string `json:"workModel"`
	InterestReason    string `json:"interestReason"`
	Visa              string `json:"visa"` // "yes" or "no"
	EeoGender         string `json:"eeoGender"`
	EeoVeteran        string `json:"eeoVeteran"`
	SubmittedFileName string `json:"submittedFileName"`

	// NEW: Added for flexibility in recruiter-led status transitions
	InterviewDate string `json:"interviewDate,omitempty"`
}

// DbApplication represents the internal job_applications row.
// Using json.RawMessage for 'Metadata' and 'AiAnalysis' fields allows you
// to handle the JSONB columns natively without needing to define complex structs.
type DbApplication struct {
	ID         string    `json:"id"`
	JobID      string    `json:"jobId"`
	UserID     string    `json:"userId"`
	Status     string    `json:"status"` // Sourced, Screening, Interview, Offer, Rejected
	AppliedAt  time.Time `json:"appliedAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
	MatchScore int       `json:"matchScore"`
	Notes      string    `json:"notes"`
	Documents  []string  `json:"documents"`

	Metadata   json.RawMessage `json:"metadata"`
	AiAnalysis json.RawMessage `json:"aiAnalysis"`

	ApplicationFeePaid float64 `json:"applicationFeePaid"`
}
type HistoryEntry struct {
	ApplicationID string    `json:"applicationId"`
	EventType     string    `json:"eventType"` // 'system' or 'recruiter_action'
	EventText     string    `json:"eventText"`
	EventDate     time.Time `json:"eventDate"`
}
