package dashboard

import (
	"context"
	"fmt"
	"net/http"

	"global-konnect-api/config"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func GetDashboardMetrics(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	ctx := context.Background()

	// Log dashboard access
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        "DASHBOARD_VIEW",
			Status:      notifications.ActivityStatusPending,
			Description: "Accessing dashboard metrics",
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(ctx, logInput)
	}()

	// ==========================================
	// 1. Fetch Aggregated KPIs
	// ==========================================
	kpiQuery := `
        SELECT 
            COUNT(*) FILTER (WHERE status != 'Rejected' AND status != 'Saved') as active,
            COUNT(*) FILTER (WHERE status = 'Interviewing') as interviews,
            COUNT(*) FILTER (WHERE status = 'Offered') as offers,
            COUNT(*) FILTER (WHERE status = 'Saved') as saved
        FROM job_applications WHERE user_id = $1
    `
	var active, interviews, offers, saved int
	if err := config.DB.QueryRow(ctx, kpiQuery, userID).Scan(&active, &interviews, &offers, &saved); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Metrics unavailable"})
		return
	}

	// ==========================================
	// 2. Fetch Chart Data (Last 6 Months)
	// ==========================================
	chartQuery := `
        WITH months AS (
            SELECT generate_series(date_trunc('month', now() - interval '5 months'), date_trunc('month', now()), '1 month'::interval) AS month
        )
        SELECT 
            TO_CHAR(m.month, 'Mon') as month,
            COUNT(ja.id) as apps
        FROM months m
        LEFT JOIN job_applications ja ON date_trunc('month', ja.applied_at) = m.month AND ja.user_id = $1
        GROUP BY m.month ORDER BY m.month ASC
    `
	rows, err := config.DB.Query(ctx, chartQuery, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Chart data unavailable"})
		return
	}
	defer rows.Close()

	var chartData []ChartData
	for rows.Next() {
		var cd ChartData
		if err := rows.Scan(&cd.Month, &cd.Apps); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Chart data unavailable"})
			return
		}
		cd.Views = cd.Apps * 3 // Placeholder: replace with actual view-tracking logic
		chartData = append(chartData, cd)
	}
	if err := rows.Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Chart data unavailable"})
		return
	}
	if chartData == nil {
		chartData = []ChartData{}
	}

	// ==========================================
	// 3. Fetch Kanban Pipeline
	// ==========================================
	pipelineQuery := `
        SELECT 
            a.id, 
            COALESCE(j.company, a.manual_company, 'Unknown'), 
            COALESCE(j.title, a.manual_role, 'Unknown'), 
            TO_CHAR(a.applied_at, 'YYYY-MM-DD'),
            a.status
        FROM job_applications a
        LEFT JOIN jobs j ON a.job_id = j.id
        WHERE a.user_id = $1
        ORDER BY a.updated_at DESC
        LIMIT 50
    `
	pipelineRows, err := config.DB.Query(ctx, pipelineQuery, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Pipeline unavailable"})
		return
	}
	defer pipelineRows.Close()

	pipeline := KanbanPipeline{
		Saved:        []PipelineItem{},
		Applied:      []PipelineItem{},
		Interviewing: []PipelineItem{},
		Offers:       []PipelineItem{},
	}

	for pipelineRows.Next() {
		var item PipelineItem
		var status string
		if err := pipelineRows.Scan(&item.ID, &item.Company, &item.Role, &item.Date, &status); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Pipeline unavailable"})
			return
		}

		switch status {
		case "Saved":
			pipeline.Saved = append(pipeline.Saved, item)
		case "Applied":
			pipeline.Applied = append(pipeline.Applied, item)
		case "Interviewing":
			pipeline.Interviewing = append(pipeline.Interviewing, item)
		case "Offered":
			pipeline.Offers = append(pipeline.Offers, item)
		}
	}
	if err := pipelineRows.Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Pipeline unavailable"})
		return
	}

	// ==========================================
	// 4. Fetch Recommended Jobs (Mocked fallback)
	// ==========================================
	// Note: In a production system, this would query your `jobs` table
	// matching user skills against job requirements.
	recommendedJobs := []RecommendedJob{
		{ID: "JB-101", Title: "Senior Frontend Engineer", Company: "FinTech Global", Location: "London, UK", Salary: "£85,000", Match: 98, Type: "Relocation Sponsored"},
		{ID: "JB-102", Title: "Full-Stack Developer", Company: "HealthSync", Location: "Toronto, Canada", Salary: "$120,000 CAD", Match: 95, Type: "Visa Sponsorship"},
		{ID: "JB-103", Title: "Backend Systems Architect", Company: "DataStream Aus", Location: "Sydney, Australia", Salary: "$150,000 AUD", Match: 88, Type: "Hybrid"},
		{ID: "JB-104", Title: "React UI/UX Specialist", Company: "DesignCo", Location: "Berlin, Germany", Salary: "€75,000", Match: 91, Type: "Relocation Sponsored"},
	}

	// ==========================================
	// Final Assembly
	// ==========================================
	c.JSON(http.StatusOK, DashboardResponse{
		KPIs: []KPI{
			{Label: "Active Applications", Value: fmt.Sprint(active), Trend: "+10%", Status: "good", Icon: "briefcase"},
			{Label: "Interviews Landed", Value: fmt.Sprint(interviews), Trend: "+2", Status: "good", Icon: "calendar"},
			{Label: "Offers Received", Value: fmt.Sprint(offers), Trend: "+1", Status: "excellent", Icon: "award"},
			{Label: "Saved Roles", Value: fmt.Sprint(saved), Trend: "0", Status: "neutral", Icon: "search"},
		},
		ChartData:       chartData,
		Pipeline:        pipeline,
		RecommendedJobs: recommendedJobs,
	})
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
