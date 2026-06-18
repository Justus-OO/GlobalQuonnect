package recruiter

import (
	"context"
	"global-konnect-api/config"
	"net/http"

	"github.com/gin-gonic/gin"
)

// 1. Post a new Job Requisition
func CreateRequisition(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	recruiterID, _ := c.Get("userID")

	var payload struct {
		Title       string `json:"title" binding:"required"`
		Location    string `json:"location" binding:"required"`
		Type        string `json:"type"`
		WorkModel   string `json:"workModel"`
		Salary      string `json:"salary"`
		Description string `json:"description"`
		AIScreening bool   `json:"aiScreening"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid job parameters"})
		return
	}

	ctx := context.Background()
	query := `
        INSERT INTO jobs (
            company_id, recruiter_id, title, location, type, work_model, 
            salary, about, status, created_at, ai_screening_enabled
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Active', NOW(), $9)
        RETURNING id
    `

	var newJobID string
	err := config.DB.QueryRow(ctx, query,
		companyID, recruiterID, payload.Title, payload.Location,
		payload.Type, payload.WorkModel, payload.Salary,
		payload.Description, payload.AIScreening,
	).Scan(&newJobID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to publish requisition"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "jobId": newJobID})
}

// 2. Fetch Company Jobs with Funnel Metrics
func GetCompanyJobs(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	query := `
        SELECT 
            j.id, j.title, j.location, j.type, j.work_model, j.status, j.salary,
            TO_CHAR(j.created_at, 'Mon DD, YYYY') as posted_at,
            COUNT(a.id) FILTER (WHERE a.status != 'Rejected') as total_applicants,
            COUNT(a.id) FILTER (WHERE a.status = 'Screening') as funnel_screening,
            COUNT(a.id) FILTER (WHERE a.status = 'Interview') as funnel_interview,
            COUNT(a.id) FILTER (WHERE a.status = 'Offer') as funnel_offer
        FROM jobs j
        LEFT JOIN job_applications a ON j.id = a.job_id
        WHERE j.company_id = $1
        GROUP BY j.id
        ORDER BY j.created_at DESC
    `

	rows, err := config.DB.Query(context.Background(), query, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch jobs"})
		return
	}
	defer rows.Close()

	var jobs []map[string]interface{}
	for rows.Next() {
		var id, title, location, jobType, workModel, status, salary, postedAt string
		var total, screen, interview, offer int

		err := rows.Scan(&id, &title, &location, &jobType, &workModel, &status, &salary, &postedAt, &total, &screen, &interview, &offer)
		if err != nil {
			continue
		}

		jobs = append(jobs, map[string]interface{}{
			"id":        id,
			"title":     title,
			"location":  location,
			"type":      jobType,
			"workModel": workModel,
			"status":    status,
			"salary":    salary,
			"postedAt":  postedAt,
			"metrics": map[string]int{
				"total":     total,
				"screening": screen,
				"interview": interview,
				"offer":     offer,
			},
		})
	}

	if jobs == nil {
		jobs = []map[string]interface{}{}
	}
	c.JSON(http.StatusOK, jobs)
}

// 4. Bulk Update Job Status (Pause/Active/Closed)
func BulkUpdateJobStatus(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	var payload struct {
		JobIDs []string `json:"jobIds" binding:"required"`
		Status string   `json:"status" binding:"required"` // e.g., "Paused", "Active", "Closed"
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	ctx := context.Background()
	query := `
        UPDATE jobs 
        SET status = $1, updated_at = NOW()
        WHERE id = ANY($2) AND company_id = $3
    `

	_, err := config.DB.Exec(ctx, query, payload.Status, payload.JobIDs, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update job statuses"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Job statuses updated"})
}

// 5. Bulk Delete / Archive Jobs
func BulkDeleteJobs(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	var payload struct {
		JobIDs []string `json:"jobIds" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	ctx := context.Background()
	// Soft delete is recommended for enterprise ATS systems
	query := `
        UPDATE jobs 
        SET status = 'Deleted', deleted_at = NOW()
        WHERE id = ANY($1) AND company_id = $2
    `

	_, err := config.DB.Exec(ctx, query, payload.JobIDs, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete jobs"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Jobs successfully removed"})
}

// 6. Duplicate an existing job
func DuplicateJob(c *gin.Context) {
	jobID := c.Param("id")
	companyID, _ := c.Get("companyID")
	recruiterID, _ := c.Get("userID")

	ctx := context.Background()

	// Copy the job but append " (Copy)" to the title and set status to Draft
	query := `
        INSERT INTO jobs (
            company_id, recruiter_id, title, location, type, work_model, 
            salary, about, tags, ai_screening_enabled, ai_reject_threshold, status, created_at
        )
        SELECT 
            company_id, $1, title || ' (Copy)', location, type, work_model, 
            salary, about, tags, ai_screening_enabled, ai_reject_threshold, 'Draft', NOW()
        FROM jobs 
        WHERE id = $2 AND company_id = $3
        RETURNING id
    `

	var newJobID string
	err := config.DB.QueryRow(ctx, query, recruiterID, jobID, companyID).Scan(&newJobID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to duplicate job"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "newJobId": newJobID, "message": "Job duplicated as Draft"})
}

// 3. Update Job Configuration & AI Settings
func UpdateJob(c *gin.Context) {
	jobID := c.Param("id")
	companyID, _ := c.Get("companyID")

	var payload struct {
		Location    string   `json:"location"`
		Budget      string   `json:"budget"`
		Type        string   `json:"type"`
		WorkModel   string   `json:"workModel"`
		Tags        []string `json:"tags"`
		AIThreshold int      `json:"aiThreshold"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid update parameters"})
		return
	}

	ctx := context.Background()
	query := `
        UPDATE jobs 
        SET location = $1, salary = $2, type = $3, work_model = $4, 
            tags = $5, ai_reject_threshold = $6, updated_at = NOW()
        WHERE id = $7 AND company_id = $8
    `

	res, err := config.DB.Exec(ctx, query,
		payload.Location, payload.Budget, payload.Type, payload.WorkModel,
		payload.Tags, payload.AIThreshold, jobID, companyID,
	)

	if err != nil || res.RowsAffected() == 0 {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update job or unauthorized"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Requisition updated"})
}
