package dashboard

// ==========================================
// Dashboard Models
// ==========================================

type KPI struct {
	Label  string `json:"label"`
	Value  string `json:"value"` // Using string to support both numbers and percentages
	Trend  string `json:"trend"`
	Status string `json:"status"`
	Icon   string `json:"icon"`
}

type ChartData struct {
	Month string `json:"month"`
	Apps  int    `json:"apps"`
	Views int    `json:"views"`
}

// NEW: For the Job Market Tab
type RecommendedJob struct {
	ID       string `json:"id"`
	Title    string `json:"title"`
	Company  string `json:"company"`
	Location string `json:"location"`
	Salary   string `json:"salary"`
	Match    int    `json:"match"`
	Type     string `json:"type"`
}

// NEW: For the Pipeline Kanban Board
type PipelineItem struct {
	ID      string `json:"id"`
	Company string `json:"company"`
	Role    string `json:"role"`
	Date    string `json:"date"`
}

type KanbanPipeline struct {
	Saved        []PipelineItem `json:"saved"`
	Applied      []PipelineItem `json:"applied"`
	Interviewing []PipelineItem `json:"interviewing"`
	Offers       []PipelineItem `json:"offers"`
}

// UPDATED: The main response payload
type DashboardResponse struct {
	KPIs            []KPI            `json:"kpis"`
	ChartData       []ChartData      `json:"chartData"`
	Pipeline        KanbanPipeline   `json:"pipeline"`        // Added Pipeline
	RecommendedJobs []RecommendedJob `json:"recommendedJobs"` // Added Jobs
}
