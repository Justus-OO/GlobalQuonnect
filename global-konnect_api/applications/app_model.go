package applications

import (
	"encoding/json"
	"time"
)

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
	Visa              string `json:"visa"`
	EeoGender         string `json:"eeoGender"`
	EeoVeteran        string `json:"eeoVeteran"`
	SubmittedFileName string `json:"submittedFileName"`

	InterviewDate string `json:"interviewDate,omitempty"`
	Stage         string `json:"stage,omitempty"`
}

type DbApplication struct {
	ID         string          `json:"id"`
	JobID      string          `json:"jobId"`
	UserID     string          `json:"userId"`
	Status     string          `json:"status"`
	Stage      string          `json:"stage,omitempty"`
	AppliedAt  time.Time       `json:"appliedAt"`
	UpdatedAt  time.Time       `json:"updatedAt"`
	MatchScore int             `json:"matchScore"`
	Notes      string          `json:"notes"`
	Documents  []string        `json:"documents"`
	Metadata   json.RawMessage `json:"metadata"`
	AiAnalysis json.RawMessage `json:"aiAnalysis"`

	ResumeURL          string     `json:"resumeUrl,omitempty"`
	InterviewDate      *time.Time `json:"interviewDate,omitempty"`
	ApplicationFeePaid float64    `json:"applicationFeePaid"`
}

type HistoryEntry struct {
	ApplicationID string    `json:"applicationId"`
	EventType     string    `json:"eventType"` // 'system', 'recruiter', 'user_action'
	EventText     string    `json:"eventText"`
	EventDate     time.Time `json:"eventDate"`
}
