package admin

type ReportType string

const (
	ReportTypeFinancial    ReportType = "Financial"
	ReportTypeUserActivity ReportType = "User Activity"
	ReportTypeSystemHealth ReportType = "System Health"
	ReportTypeAIUsage      ReportType = "AI Usage"
)

type ReportFormat string

const (
	ReportFormatPDF  ReportFormat = "PDF"
	ReportFormatCSV  ReportFormat = "CSV"
	ReportFormatXLSX ReportFormat = "XLSX"
)

type ReportStatus string

const (
	ReportStatusReady      ReportStatus = "Ready"
	ReportStatusProcessing ReportStatus = "Processing"
	ReportStatusFailed     ReportStatus = "Failed"
)

type ReportRecord struct {
	ID          string       `json:"id"`
	Name        string       `json:"name"`
	Type        ReportType   `json:"type"`
	Format      ReportFormat `json:"format"`
	GeneratedBy string       `json:"generatedBy"`
	Date        string       `json:"date"`
	Status      ReportStatus `json:"status"`
	Size        string       `json:"size"`
}

type ReportMetric struct {
	Label string `json:"label"`
	Value string `json:"val"`
	Trend string `json:"trend"`
	Up    bool   `json:"up"`
}

type ReportChartPoint struct {
	Label   string `json:"label"`
	Revenue int    `json:"revenue"`
	Usage   int    `json:"usage"`
}

type ReportsDashboardResponse struct {
	Metrics   map[string]ReportMetric `json:"metrics"`
	ChartData []ReportChartPoint      `json:"chartData"`
	Reports   []ReportRecord          `json:"reports"`
}

type GenerateReportInput struct {
	Type       ReportType   `json:"type" binding:"required"`
	Format     ReportFormat `json:"format" binding:"required"`
	StartDate  string       `json:"startDate"`
	EndDate    string       `json:"endDate"`
	EmailReady bool         `json:"emailReady"`
}
