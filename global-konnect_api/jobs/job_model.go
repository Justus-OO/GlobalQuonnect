package jobs

// AIAnalysis represents the structured output from your Gemini pipeline
type AIAnalysis struct {
	Strengths []string `json:"strengths"`
	Gaps      []string `json:"gaps"`
	Summary   string   `json:"summary"`
}

// JobMetrics is used to track job statistics
type JobMetrics struct {
	Total     int `json:"total"`
	Screening int `json:"screening"`
	Interview int `json:"interview"`
	Offer     int `json:"offer"`
}

// Job represents the full requisition model in your database
type Job struct {
	// Identity & Metadata
	ID          string `json:"id"`
	CompanyID   string `json:"companyId"`   // Links job to the specific tenant
	InternalID  string `json:"internalId"`  // e.g., "REQ-2026-001"
	RecruiterID string `json:"recruiterId"` // Tracks which user created the job
	Title       string `json:"title"`
	Company     string `json:"company"`
	Department  string `json:"department"` // Synced with DB and React UI
	Location    string `json:"location"`
	Salary      string `json:"salary"`
	Type        string `json:"type"`      // 'Full-time', 'Contract', etc.
	WorkModel   string `json:"workModel"` // 'Remote', 'Hybrid', 'On-site'

	// Content & Requirements
	LogoGradient string   `json:"logoGradient"`
	Culture      []string `json:"culture"`
	About        string   `json:"about"`
	Description  string   `json:"description,omitempty"`
	Requirements []string `json:"requirements"`
	Benefits     []string `json:"benefits"`

	// Timelines & State
	PostedAt string `json:"postedAt"`
	Deadline string `json:"deadline"`
	IsActive bool   `json:"isActive"`
	Status   string `json:"status"`  // 'Active', 'Draft', 'Paused', 'Closed'
	Urgency  string `json:"urgency"` // 'Normal', 'High', 'Critical'

	// ATS & Routing Logic
	Sponsorship        bool   `json:"sponsorship"`
	AIScreeningEnabled bool   `json:"aiScreeningEnabled"`
	ApplicationMethod  string `json:"applicationMethod"` // 'INTERNAL', 'EMAIL', or 'EXTERNAL'
	ApplyTarget        string `json:"applyTarget"`       // URL or Email destination
	Source             string `json:"source"`            // Platform origin

	// Analytics & AI
	MatchScore int        `json:"matchScore,omitempty"`
	AIAnalysis AIAnalysis `json:"aiAnalysis"`
	Metrics    JobMetrics `json:"metrics,omitempty"`

	RoleLevel    string `json:"roleLevel"`
	CompanyStage string `json:"companyStage"`
}

// JobCreationPayload is used to map incoming POST requests from your React Create Modal
type JobCreationPayload struct {
	Title              string   `json:"title" binding:"required,min=3"`
	Company            string   `json:"company"`
	Department         string   `json:"department"` // Synced with React UI
	Location           string   `json:"location" binding:"required"`
	Type               string   `json:"type"`
	WorkModel          string   `json:"workModel"`
	Urgency            string   `json:"urgency"` // Synced with React UI
	Salary             string   `json:"salary"`
	Description        string   `json:"description" binding:"required,min=50"`
	Requirements       []string `json:"requirements"`
	Benefits           []string `json:"benefits"`
	AIScreeningEnabled bool     `json:"aiScreening"`
	ApplicationMethod  string   `json:"applyMethod"`
	ApplyTarget        string   `json:"applyTarget"`
}

// JobUpdatePayload is used for updating job details
type JobUpdatePayload struct {
	Location  string `json:"location"`
	Budget    string `json:"budget"`
	Type      string `json:"type"`
	WorkModel string `json:"workModel"`
}

// BulkJobStatusPayload is used for bulk updating job statuses
type BulkJobStatusPayload struct {
	JobIDs []string `json:"jobIds" binding:"required"`
	Status string   `json:"status" binding:"required"`
}

// BulkDeleteJobsPayload is used for bulk deletion of jobs
type BulkDeleteJobsPayload struct {
	JobIDs []string `json:"jobIds" binding:"required"`
}

// JobPipelineMetrics is used for the "Funnel Activity" in your data grid
type JobPipelineMetrics struct {
	JobID        string `json:"jobId"`
	TotalViews   int    `json:"views"`
	TotalApplied int    `json:"applied"`
	Screening    int    `json:"screening"`
	Interviewing int    `json:"interviewing"`
	Offered      int    `json:"offered"`
}
