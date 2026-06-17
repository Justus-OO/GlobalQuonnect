package applications

import "time"

// ApplicationPayload EXACTLY matches the JSON sent from React ApplyModal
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
	Visa              string `json:"visa"` // Tracks "yes" or "no"
	EeoGender         string `json:"eeoGender"`
	EeoVeteran        string `json:"eeoVeteran"`
	SubmittedFileName string `json:"submittedFileName"`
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
	ApplicationFeePaid float64   `json:"applicationFeePaid"`
}
