package tracker

type HistoryEvent struct {
	Type string `json:"type"`
	Text string `json:"text"`
	Date string `json:"date"`
}

type NextStep struct {
	Title string `json:"title"`
	Date  string `json:"date"`
}

type Application struct {
	ID           string         `json:"id"`
	Company      string         `json:"company"`
	Role         string         `json:"role"`
	Location     string         `json:"location"`
	Salary       string         `json:"salary"`
	Status       string         `json:"status"`
	AppliedDate  *string        `json:"appliedDate"`
	LastUpdate   string         `json:"lastUpdate"`
	MatchScore   int            `json:"matchScore"`
	LogoGradient string         `json:"logoGradient"`
	NextStep     *NextStep      `json:"nextStep"`
	Notes        string         `json:"notes"`
	History      []HistoryEvent `json:"history"`
	Documents    []string       `json:"documents"`
}

type UpdateStatusInput struct {
	Status string `json:"status" binding:"required,oneof=Saved Applied Interviewing Offered Rejected"`
}

type AIPrepInput struct {
	Company  string `json:"company"`
	Role     string `json:"role"`
	NextStep string `json:"nextStep"`
}

type AIPrepResponse struct {
	PrepText string `json:"prepText"`
}
