package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/jobs"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func getSafeCompanyID(c *gin.Context) (string, error) {
	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		return "", fmt.Errorf("no companyID in context")
	}
	companyID := fmt.Sprintf("%v", companyIDContext)
	if companyID == "<nil>" || companyID == "" {
		return "", fmt.Errorf("invalid companyID format")
	}
	return companyID, nil
}
func CreateRequisition(c *gin.Context) {
	// 1. Secure Identity Resolution
	companyID, err := getSafeCompanyID(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: Missing Company Context"})
		return
	}

	recruiterID, exists := c.Get("userID")
	if !exists || recruiterID == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: Missing User Context"})
		return
	}

	recruiterIDStr := fmt.Sprintf("%v", recruiterID)

	// 2. Strict Input Binding
	var payload jobs.JobCreationPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Validation failed: Check Title (req) and Description (min 50 chars)."})
		return
	}

	// Log job creation attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(recruiterIDStr),
			Type:         notifications.ActivityTypeJobCreate,
			Status:       notifications.ActivityStatusPending,
			Description:  fmt.Sprintf("Attempting to create job requisition: %s", payload.Title),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("job"),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	// 3. Dynamic Company Lookup
	// We ignore payload.Company and look it up based on the authenticated context.
	var companyName string
	err = config.DB.QueryRow(context.Background(),
		"SELECT name FROM companies WHERE id = $1", companyID).Scan(&companyName)

	// Fallback: If DB query fails or name is empty, provide a clean default
	if err != nil || strings.TrimSpace(companyName) == "" {
		companyName = "Confidential Opportunity"
	}

	// 4. Prepare JSONB Fields
	reqBytes, _ := json.Marshal(payload.Requirements)
	if len(payload.Requirements) == 0 {
		reqBytes = []byte("[]")
	}

	benBytes, _ := json.Marshal(payload.Benefits)
	if len(payload.Benefits) == 0 {
		benBytes = []byte("[]")
	}

	appMethod := "INTERNAL"
	if payload.ApplicationMethod != "" {
		appMethod = payload.ApplicationMethod
	}

	// 5. Database Execution
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
        INSERT INTO jobs (
            company_id, recruiter_id, company, title, department, location, type, work_model, 
            salary, about, requirements, benefits, ai_screening_enabled, 
            application_method, apply_target, urgency, status, created_at, updated_at
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, 
            $9, $10, $11, $12, $13, 
            $14, $15, $16, 'Active', NOW(), NOW()
        )
        RETURNING id
    `

	var newJobID string
	err = config.DB.QueryRow(ctx, query,
		companyID,
		recruiterID,
		companyName, // Dynamically sourced
		strings.TrimSpace(payload.Title),
		strings.TrimSpace(payload.Department),
		strings.TrimSpace(payload.Location),
		payload.Type,
		payload.WorkModel,
		payload.Salary,
		payload.Description,
		reqBytes,
		benBytes,
		payload.AIScreeningEnabled,
		appMethod,
		strings.TrimSpace(payload.ApplyTarget),
		payload.Urgency,
	).Scan(&newJobID)

	if err != nil {
		fmt.Printf("[SQL ERROR] Recruiter %v failed to create job: %v\n", recruiterID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to publish requisition. Please try again."})
		return
	}

	// 6. Async Audit Log
	go func(jobID string, rID interface{}) {
		_, _ = config.DB.Exec(context.Background(),
			"INSERT INTO application_history (application_id, event_type, event_text, event_date) VALUES ($1, 'system', 'Job requisition published', NOW())",
			jobID)
	}(newJobID, recruiterID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"jobId":   newJobID,
		"message": "Job published successfully",
	})
}
func GetCompanyJobs(c *gin.Context) {
	companyID, err := getSafeCompanyID(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}

	query := `
        SELECT 
            j.id, COALESCE(j.title, 'Untitled'), COALESCE(j.location, 'Remote'), COALESCE(j.type, 'Full-time'), 
            COALESCE(j.work_model, 'Flexible'), COALESCE(j.salary, 'Competitive'),
            TO_CHAR(j.created_at, 'Mon DD, YYYY') as posted_at,
            COALESCE(j.status, 'Active') as status,
            COUNT(a.id) FILTER (WHERE a.status != 'Rejected') as total_applicants,
            COUNT(a.id) FILTER (WHERE a.status = 'Applied') as funnel_applied,
            COUNT(a.id) FILTER (WHERE a.status = 'Interviewing') as funnel_interviewing,
            COUNT(a.id) FILTER (WHERE a.status = 'Offered') as funnel_offered
        FROM jobs j
        LEFT JOIN job_applications a ON j.id = a.job_id
        WHERE j.company_id = $1
        GROUP BY j.id
        ORDER BY j.created_at DESC
    `

	rows, dbErr := config.DB.Query(context.Background(), query, companyID)
	if dbErr != nil {
		fmt.Printf("[SQL ERROR - GetCompanyJobs]: %v\n", dbErr)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch jobs"})
		return
	}
	defer rows.Close()

	var companyJobs []map[string]interface{}
	for rows.Next() {
		var id, title, location, jobType, workModel, salary, postedAt, status string
		var total, applied, interview, offer int

		scanErr := rows.Scan(&id, &title, &location, &jobType, &workModel, &salary, &postedAt, &status, &total, &applied, &interview, &offer)
		if scanErr != nil {
			fmt.Printf("[SCAN ERROR - GetCompanyJobs]: %v\n", scanErr)
			continue
		}

		companyJobs = append(companyJobs, map[string]interface{}{
			"id":        id,
			"title":     title,
			"location":  location,
			"type":      jobType,
			"workModel": workModel,
			"salary":    salary,
			"postedAt":  postedAt,
			"status":    status,
			"metrics": map[string]int{
				"total":     total,
				"screening": applied,
				"interview": interview,
				"offer":     offer,
			},
		})
	}

	if companyJobs == nil {
		companyJobs = []map[string]interface{}{}
	}
	c.JSON(http.StatusOK, companyJobs)
}
func BulkUpdateJobStatus(c *gin.Context) {
	companyID, err := getSafeCompanyID(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}

	var payload struct {
		JobIDs []string `json:"jobIds" binding:"required"`
		Status string   `json:"status" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	if len(payload.JobIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "At least one job ID is required"})
		return
	}

	query := `
            UPDATE jobs 
            SET status = $1, updated_at = NOW()
            WHERE id = ANY($2) AND company_id = $3
        `

	res, dbErr := config.DB.Exec(context.Background(), query, payload.Status, payload.JobIDs, companyID)
	if dbErr != nil {
		fmt.Printf("[SQL ERROR - BulkUpdateJobStatus]: %v\n", dbErr)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update job statuses"})
		return
	}

	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No matching jobs found for this company"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Job statuses updated"})
}
func BulkDeleteJobs(c *gin.Context) {
	companyID, err := getSafeCompanyID(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}

	var payload struct {
		JobIDs []string `json:"jobIds" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	if len(payload.JobIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "At least one job ID is required"})
		return
	}

	query := `DELETE FROM jobs WHERE id = ANY($1) AND company_id = $2`

	res, dbErr := config.DB.Exec(context.Background(), query, payload.JobIDs, companyID)
	if dbErr != nil {
		fmt.Printf("[SQL ERROR - BulkDeleteJobs]: %v\n", dbErr)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete jobs"})
		return
	}

	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No matching jobs found for this company"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Jobs successfully removed"})
}
func DuplicateJob(c *gin.Context) {
	jobID := c.Param("id")
	companyID, err := getSafeCompanyID(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}
	recruiterID, _ := c.Get("userID")

	query := `
            INSERT INTO jobs (
                company_id, recruiter_id, company, title, department, location, type, work_model, 
                salary, about, requirements, benefits, ai_screening_enabled, 
                application_method, apply_target, urgency, status, created_at, updated_at
            )
            SELECT 
                company_id, $1, company, COALESCE(title, 'Job') || ' (Copy)', department, location, type, work_model, 
                salary, about, requirements, benefits, ai_screening_enabled, 
                application_method, apply_target, urgency, 'Draft', NOW(), NOW()
            FROM jobs 
            WHERE id = $2 AND company_id = $3
            RETURNING id
        `

	var newJobID string
	dbErr := config.DB.QueryRow(context.Background(), query, recruiterID, jobID, companyID).Scan(&newJobID)

	if dbErr != nil {
		fmt.Printf("[SQL ERROR - DuplicateJob]: %v\n", dbErr)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to duplicate job"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "newJobId": newJobID, "message": "Job duplicated successfully"})
}
func UpdateJob(c *gin.Context) {
	jobID := c.Param("id")
	companyID, err := getSafeCompanyID(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}

	var payload struct {
		Location  string `json:"location"`
		Budget    string `json:"budget"`
		Type      string `json:"type"`
		WorkModel string `json:"workModel"`
	}

	if bindErr := c.ShouldBindJSON(&payload); bindErr != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid update parameters"})
		return
	}

	query := `
        UPDATE jobs 
        SET location = $1, salary = $2, type = $3, work_model = $4, updated_at = NOW()
        WHERE id = $5 AND company_id = $6
    `

	res, dbErr := config.DB.Exec(context.Background(), query,
		payload.Location, payload.Budget, payload.Type, payload.WorkModel,
		jobID, companyID,
	)

	if dbErr != nil || res.RowsAffected() == 0 {
		fmt.Printf("[SQL ERROR - UpdateJob]: %v\n", dbErr)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update job or unauthorized"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Requisition updated"})
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
