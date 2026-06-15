package jobs

type AIAnalysis struct {
	Strengths []string `json:"strengths"`
	Gaps      []string `json:"gaps"`
	Summary   string   `json:"summary"`
}

type Job struct {
	ID           string     `json:"id"`
	Title        string     `json:"title"`
	Company      string     `json:"company"`
	Location     string     `json:"location"`
	Salary       string     `json:"salary"`
	Type         string     `json:"type"`
	WorkModel    string     `json:"workModel"`
	PostedAt     string     `json:"postedAt"`
	MatchScore   int        `json:"matchScore"`
	Sponsorship  bool       `json:"sponsorship"`
	LogoGradient string     `json:"logoGradient"`
	Culture      []string   `json:"culture"`
	About        string     `json:"about"`
	Requirements []string   `json:"requirements"`
	Benefits     []string   `json:"benefits"`
	AIAnalysis   AIAnalysis `json:"aiAnalysis"`
}
