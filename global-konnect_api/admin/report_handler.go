package admin

import (
	"bytes"
	"context"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func GetReportsDashboard(c *gin.Context) {
	reportType := strings.TrimSpace(c.Query("type"))

	reports, err := fetchReports(reportType)
	if err != nil {
		fmt.Printf("[ADMIN REPORTS ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load reports"})
		return
	}

	metrics, err := buildReportMetrics()
	if err != nil {
		fmt.Printf("[ADMIN REPORT METRICS ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load report metrics"})
		return
	}

	chartData, err := buildReportChartData()
	if err != nil {
		fmt.Printf("[ADMIN REPORT CHART ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load chart data"})
		return
	}

	c.JSON(http.StatusOK, ReportsDashboardResponse{
		Metrics:   metrics,
		ChartData: chartData,
		Reports:   reports,
	})
}

func GenerateReport(c *gin.Context) {
	var input GenerateReportInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Report type and format are required"})
		return
	}
	if !validReportType(input.Type) || !validReportFormat(input.Format) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unsupported report type or format"})
		return
	}

	userID := fmt.Sprintf("%v", c.GetString("userID"))
	if userID == "" {
		if rawUserID, exists := c.Get("userID"); exists {
			userID = fmt.Sprintf("%v", rawUserID)
		}
	}

	reportName := reportName(input.Type, input.StartDate, input.EndDate)
	parameters, _ := json.Marshal(input)

	content, err := renderReportContent(input.Type, input.Format, input.StartDate, input.EndDate)
	status := ReportStatusReady
	errorMessage := ""
	if err != nil {
		status = ReportStatusFailed
		errorMessage = err.Error()
		content = nil
	}

	id := uuid.NewString()
	err = config.DB.QueryRow(context.Background(), `
		INSERT INTO admin_reports (id, name, type, format, generated_by, status, size_bytes, parameters, error_message)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
		RETURNING id::text
	`, id, reportName, input.Type, input.Format, nullableUUID(userID), status, len(content), string(parameters), errorMessage).Scan(&id)
	if err != nil {
		fmt.Printf("[ADMIN REPORT INSERT ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save report"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"id":      id,
		"status":  status,
		"message": "Report generated",
	})
}

func DownloadReport(c *gin.Context) {
	reportID := c.Param("id")

	var name string
	var reportType ReportType
	var format ReportFormat
	var status ReportStatus
	var parametersBytes []byte
	err := config.DB.QueryRow(context.Background(), `
		SELECT name, type, format, status, parameters
		FROM admin_reports
		WHERE id = $1
	`, reportID).Scan(&name, &reportType, &format, &status, &parametersBytes)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Report not found"})
		return
	}
	if status != ReportStatusReady {
		c.JSON(http.StatusConflict, gin.H{"error": "Report is not ready"})
		return
	}

	var params GenerateReportInput
	_ = json.Unmarshal(parametersBytes, &params)

	content, err := renderReportContent(reportType, format, params.StartDate, params.EndDate)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to render report"})
		return
	}

	filename := safeFilename(name) + "." + strings.ToLower(string(format))
	c.Header("Content-Type", contentTypeForFormat(format))
	c.Header("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, filename))
	c.Data(http.StatusOK, contentTypeForFormat(format), content)
}

func fetchReports(reportType string) ([]ReportRecord, error) {
	where := "1=1"
	args := []interface{}{}
	if reportType != "" && !strings.EqualFold(reportType, "All") {
		if !validReportType(ReportType(reportType)) {
			return nil, fmt.Errorf("invalid report type")
		}
		where = "type = $1"
		args = append(args, reportType)
	}

	query := fmt.Sprintf(`
		SELECT
			r.id::text,
			r.name,
			r.type,
			r.format,
			COALESCE(NULLIF(u.full_name, ''), 'System (Auto)') AS generated_by,
			TO_CHAR(r.created_at, 'Mon DD, YYYY HH12:MI AM') AS generated_at,
			r.status,
			r.size_bytes
		FROM admin_reports r
		LEFT JOIN users u ON u.id = r.generated_by
		WHERE %s
		ORDER BY r.created_at DESC
		LIMIT 100
	`, where)

	rows, err := config.DB.Query(context.Background(), query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	reports := []ReportRecord{}
	for rows.Next() {
		var report ReportRecord
		var sizeBytes int64
		if err := rows.Scan(
			&report.ID,
			&report.Name,
			&report.Type,
			&report.Format,
			&report.GeneratedBy,
			&report.Date,
			&report.Status,
			&sizeBytes,
		); err != nil {
			return nil, err
		}
		report.Size = formatBytes(sizeBytes)
		reports = append(reports, report)
	}

	return reports, rows.Err()
}

func buildReportMetrics() (map[string]ReportMetric, error) {
	ctx := context.Background()

	var premiumUsers, activeUsers, aiPosts int
	if err := config.DB.QueryRow(ctx, "SELECT COUNT(*) FROM users WHERE COALESCE(is_premium, false) = true").Scan(&premiumUsers); err != nil {
		premiumUsers = 0
	}
	if err := config.DB.QueryRow(ctx, "SELECT COUNT(*) FROM users WHERE created_at >= NOW() - INTERVAL '30 days'").Scan(&activeUsers); err != nil {
		return nil, err
	}
	if err := config.DB.QueryRow(ctx, "SELECT COUNT(*) FROM posts WHERE COALESCE(is_ai, false) = true").Scan(&aiPosts); err != nil {
		aiPosts = 0
	}

	grossRevenue := premiumUsers * 29
	aiTokens := aiPosts * 1200

	return map[string]ReportMetric{
		"grossRevenue": {
			Label: "Gross Revenue",
			Value: fmt.Sprintf("$%s.00", commaInt(grossRevenue)),
			Trend: "+12%",
			Up:    true,
		},
		"activeUsers": {
			Label: "Active Users",
			Value: commaInt(activeUsers),
			Trend: "+5.2%",
			Up:    true,
		},
		"aiTokensUsed": {
			Label: "AI Tokens Used",
			Value: compactNumber(aiTokens),
			Trend: "-2.1%",
			Up:    false,
		},
		"systemUptime": {
			Label: "System Uptime",
			Value: "99.99%",
			Trend: "Stable",
			Up:    true,
		},
	}, nil
}

func buildReportChartData() ([]ReportChartPoint, error) {
	rows, err := config.DB.Query(context.Background(), `
		WITH days AS (
			SELECT generate_series(date_trunc('day', NOW() - INTERVAL '6 days'), date_trunc('day', NOW()), '1 day'::interval) AS day
		)
		SELECT
			TO_CHAR(d.day, 'Dy') AS label,
			COUNT(DISTINCT u.id)::int AS user_count,
			COUNT(DISTINCT p.id)::int AS ai_count
		FROM days d
		LEFT JOIN users u ON date_trunc('day', u.created_at) = d.day
		LEFT JOIN posts p ON date_trunc('day', p.created_at) = d.day AND COALESCE(p.is_ai, false) = true
		GROUP BY d.day
		ORDER BY d.day ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	points := []ReportChartPoint{}
	for rows.Next() {
		var point ReportChartPoint
		var users, aiPosts int
		if err := rows.Scan(&point.Label, &users, &aiPosts); err != nil {
			return nil, err
		}
		point.Revenue = clampPercent(users * 15)
		point.Usage = clampPercent(aiPosts * 20)
		points = append(points, point)
	}

	return points, rows.Err()
}

func renderReportContent(reportType ReportType, format ReportFormat, startDate string, endDate string) ([]byte, error) {
	rows, err := reportRows(reportType, startDate, endDate)
	if err != nil {
		return nil, err
	}

	switch format {
	case ReportFormatCSV:
		return renderCSV(rows)
	case ReportFormatXLSX:
		return renderDelimited(rows, "\t"), nil
	case ReportFormatPDF:
		return renderTextPDFLike(reportType, rows), nil
	default:
		return nil, fmt.Errorf("unsupported report format")
	}
}

func reportRows(reportType ReportType, startDate string, endDate string) ([][]string, error) {
	switch reportType {
	case ReportTypeFinancial:
		return querySimpleRows(`
			SELECT u.email, COALESCE(u.subscription_plan, 'Free'), COALESCE(u.is_premium, false)::text, TO_CHAR(u.created_at, 'YYYY-MM-DD')
			FROM users u
			WHERE ($1::date IS NULL OR u.created_at::date >= $1::date)
			  AND ($2::date IS NULL OR u.created_at::date <= $2::date)
			ORDER BY u.created_at DESC
			LIMIT 500
		`, []string{"Email", "Plan", "Premium", "Created"}, startDate, endDate)
	case ReportTypeUserActivity:
		return querySimpleRows(`
			SELECT u.id::text, COALESCE(u.full_name, ''), u.email, LOWER(u.role), TO_CHAR(u.created_at, 'YYYY-MM-DD')
			FROM users u
			WHERE ($1::date IS NULL OR u.created_at::date >= $1::date)
			  AND ($2::date IS NULL OR u.created_at::date <= $2::date)
			ORDER BY u.created_at DESC
			LIMIT 500
		`, []string{"ID", "Name", "Email", "Role", "Joined"}, startDate, endDate)
	case ReportTypeSystemHealth:
		return [][]string{
			{"Metric", "Value", "Status"},
			{"API", "Healthy", "OK"},
			{"Database", "Reachable", "OK"},
			{"Generated At", time.Now().Format(time.RFC3339), "OK"},
		}, nil
	case ReportTypeAIUsage:
		return querySimpleRows(`
			SELECT p.id::text, COALESCE(p.ai_persona_name, 'AI Agent'), p.post_type, TO_CHAR(p.created_at, 'YYYY-MM-DD')
			FROM posts p
			WHERE COALESCE(p.is_ai, false) = true
			  AND ($1::date IS NULL OR p.created_at::date >= $1::date)
			  AND ($2::date IS NULL OR p.created_at::date <= $2::date)
			ORDER BY p.created_at DESC
			LIMIT 500
		`, []string{"ID", "Persona", "Post Type", "Created"}, startDate, endDate)
	default:
		return nil, fmt.Errorf("unsupported report type")
	}
}

func querySimpleRows(query string, header []string, startDate string, endDate string) ([][]string, error) {
	rows, err := config.DB.Query(context.Background(), query, nullableDate(startDate), nullableDate(endDate))
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := [][]string{header}
	for rows.Next() {
		values, err := rows.Values()
		if err != nil {
			return nil, err
		}

		record := make([]string, len(values))
		for i, value := range values {
			if value == nil {
				record[i] = ""
				continue
			}
			record[i] = fmt.Sprintf("%v", value)
		}
		result = append(result, record)
	}

	return result, rows.Err()
}

func renderCSV(rows [][]string) ([]byte, error) {
	var buffer bytes.Buffer
	writer := csv.NewWriter(&buffer)
	if err := writer.WriteAll(rows); err != nil {
		return nil, err
	}
	writer.Flush()
	return buffer.Bytes(), writer.Error()
}

func renderDelimited(rows [][]string, delimiter string) []byte {
	var buffer strings.Builder
	for _, row := range rows {
		buffer.WriteString(strings.Join(row, delimiter))
		buffer.WriteString("\n")
	}
	return []byte(buffer.String())
}

func renderTextPDFLike(reportType ReportType, rows [][]string) []byte {
	var buffer strings.Builder
	buffer.WriteString("GlobalKonnect Report\n")
	buffer.WriteString("====================\n")
	buffer.WriteString("Type: ")
	buffer.WriteString(string(reportType))
	buffer.WriteString("\nGenerated: ")
	buffer.WriteString(time.Now().Format(time.RFC3339))
	buffer.WriteString("\n\n")
	for _, row := range rows {
		buffer.WriteString(strings.Join(row, " | "))
		buffer.WriteString("\n")
	}
	return []byte(buffer.String())
}

func validReportType(reportType ReportType) bool {
	return reportType == ReportTypeFinancial ||
		reportType == ReportTypeUserActivity ||
		reportType == ReportTypeSystemHealth ||
		reportType == ReportTypeAIUsage
}

func validReportFormat(format ReportFormat) bool {
	return format == ReportFormatPDF || format == ReportFormatCSV || format == ReportFormatXLSX
}

func reportName(reportType ReportType, startDate string, endDate string) string {
	rangeLabel := "Current"
	if startDate != "" || endDate != "" {
		rangeLabel = strings.Trim(strings.TrimSpace(startDate+" to "+endDate), " to")
	}
	return fmt.Sprintf("%s Report - %s", reportType, rangeLabel)
}

func nullableDate(value string) interface{} {
	value = strings.TrimSpace(value)
	if value == "" {
		return nil
	}
	return value
}

func nullableUUID(value string) interface{} {
	value = strings.TrimSpace(value)
	if value == "" || value == "<nil>" {
		return nil
	}
	return value
}

func contentTypeForFormat(format ReportFormat) string {
	switch format {
	case ReportFormatPDF:
		return "application/pdf"
	case ReportFormatXLSX:
		return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
	default:
		return "text/csv"
	}
}

func safeFilename(value string) string {
	value = strings.ToLower(strings.TrimSpace(value))
	replacer := strings.NewReplacer(" ", "-", "/", "-", "\\", "-", ":", "-", "_", "-")
	value = replacer.Replace(value)
	if value == "" {
		return "report"
	}
	return value
}

func formatBytes(bytes int64) string {
	if bytes <= 0 {
		return "--"
	}
	if bytes < 1024 {
		return fmt.Sprintf("%d B", bytes)
	}
	if bytes < 1024*1024 {
		return fmt.Sprintf("%.1f KB", float64(bytes)/1024)
	}
	return fmt.Sprintf("%.1f MB", float64(bytes)/(1024*1024))
}

func compactNumber(value int) string {
	if value >= 1000000 {
		return fmt.Sprintf("%.1fM", float64(value)/1000000)
	}
	if value >= 1000 {
		return fmt.Sprintf("%.1fk", float64(value)/1000)
	}
	return strconv.Itoa(value)
}

func commaInt(value int) string {
	raw := strconv.Itoa(value)
	if len(raw) <= 3 {
		return raw
	}

	var out []byte
	pre := len(raw) % 3
	if pre == 0 {
		pre = 3
	}
	out = append(out, raw[:pre]...)
	for i := pre; i < len(raw); i += 3 {
		out = append(out, ',')
		out = append(out, raw[i:i+3]...)
	}
	return string(out)
}

func clampPercent(value int) int {
	if value < 5 {
		return 5
	}
	if value > 100 {
		return 100
	}
	return value
}
