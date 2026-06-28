package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"global-konnect-api/config"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// ============================================================================
// 1. GET ATS DROPDOWN
// ============================================================================
func GetATSJobDropdown(c *gin.Context) {
	companyIDContext, exists := c.Get("companyID")

	fmt.Printf("[DEBUG] Raw companyID from context: %v | Exists: %v\n", companyIDContext, exists)

	if !exists || companyIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: No company context found."})
		return
	}

	companyID := fmt.Sprintf("%v", companyIDContext)

	fmt.Printf("[DEBUG] Querying jobs for companyID: %s\n", companyID)

	query := `SELECT id, title FROM jobs WHERE company_id = $1 ORDER BY created_at DESC`

	rows, err := config.DB.Query(context.Background(), query, companyID)
	if err != nil {
		fmt.Printf("[CRITICAL SQL ERROR] GetATSJobDropdown: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load jobs"})
		return
	}
	defer rows.Close()

	var jobs []map[string]string
	for rows.Next() {
		var id, title string
		if err := rows.Scan(&id, &title); err == nil {
			jobs = append(jobs, map[string]string{"id": id, "label": title})
		}
	}

	fmt.Printf("[DEBUG] Found %d jobs for this company\n", len(jobs))

	if jobs == nil {
		jobs = []map[string]string{}
	}
	c.JSON(http.StatusOK, jobs)
}

// ============================================================================
// 2. GET APPLICANTS (UPDATED WITH AI INSIGHTS JOIN)
// ============================================================================
func GetJobApplicants(c *gin.Context) {
	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}
	companyID := fmt.Sprintf("%v", companyIDContext)
	jobID := c.Param("jobId")

	// Added LEFT JOIN ai_application_insights to pull AI data directly into the ATS board
	query := `
       SELECT 
          a.id, u.full_name, 
          COALESCE(p.headline, 'Professional') as current_role, 
          COALESCE(p.experience::text, '0') as experience, 
          COALESCE(p.location, 'Remote') as location,
          COALESCE(p.expected_salary, 'Negotiable') as expected_salary,
          COALESCE(p.skills::text, '[]') as skills,
          a.status as stage, 
          COALESCE(TO_CHAR(a.interview_date, 'YYYY-MM-DD"T"HH24:MI:SS'), '') as interview_date,
          COALESCE(a.match_score, 0) as match_score, 
          TO_CHAR(a.applied_at, 'Mon DD, YYYY') as applied_date,
          COALESCE(TO_CHAR(u.updated_at, 'Mon DD, YYYY'), 'Recently') as last_active,
          j.id as job_id,
          j.title as job_title,
          COALESCE(ai.summary, '') as ai_summary,
          COALESCE(ai.strengths::text, '[]') as ai_strengths,
          COALESCE(ai.gaps_and_weaknesses::text, '[]') as ai_gaps
       FROM job_applications a
       JOIN users u ON a.user_id = u.id
       LEFT JOIN user_profiles p ON u.id = p.user_id
       JOIN jobs j ON a.job_id = j.id
       LEFT JOIN ai_application_insights ai ON a.id = ai.application_id
       WHERE j.id = $1 AND j.company_id = $2
       ORDER BY a.match_score DESC, a.applied_at ASC
    `

	rows, err := config.DB.Query(context.Background(), query, jobID, companyID)
	if err != nil {
		fmt.Printf("[CRITICAL ATS FETCH ERROR]: %v\n", err)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to load pipeline data"})
		return
	}
	defer rows.Close()

	var applicants []map[string]interface{}

	for rows.Next() {
		var id, name, currentRole, experience, location, expectedSalary string
		var skillsStr, aiSummary, aiStrengthsStr, aiGapsStr string
		var dbStage, interviewDate, appliedDate, lastActive, jobIDStr, jobTitle string
		var matchScore int

		err := rows.Scan(
			&id, &name, &currentRole, &experience, &location, &expectedSalary,
			&skillsStr, &dbStage, &interviewDate, &matchScore,
			&appliedDate, &lastActive, &jobIDStr, &jobTitle,
			&aiSummary, &aiStrengthsStr, &aiGapsStr,
		)

		if err != nil {
			fmt.Printf("[ROW SCAN ERROR]: %v\n", err)
			continue
		}

		// --- STAGE NORMALIZATION ---
		normalizedStage := "Sourced" // Default
		switch strings.ToLower(dbStage) {
		case "applied", "new", "sourced":
			normalizedStage = "Sourced"
		case "screening":
			normalizedStage = "Screening"
		case "interview", "interviewing":
			normalizedStage = "Interview"
		case "offer", "offered":
			normalizedStage = "Offer"
		case "rejected":
			normalizedStage = "Rejected"
		}

		// Safely parse JSON
		var skills []string
		json.Unmarshal([]byte(skillsStr), &skills)

		// Map AI Analysis
		var aiAnalysis map[string]interface{}
		if aiSummary != "" {
			var pros, cons []string
			json.Unmarshal([]byte(aiStrengthsStr), &pros)
			json.Unmarshal([]byte(aiGapsStr), &cons)
			aiAnalysis = map[string]interface{}{
				"summary": aiSummary,
				"pros":    pros,
				"cons":    cons,
			}
		} else {
			aiAnalysis = map[string]interface{}{
				"summary": "AI screening is pending or disabled for this candidate.",
				"pros":    []string{},
				"cons":    []string{},
			}
		}

		// Assuming generateAvatarContext is defined elsewhere in your recruiter package
		initials, color := generateAvatarContext(name)

		if strings.HasPrefix(experience, "[") {
			experience = "0"
		}
		if !strings.Contains(experience, "yr") {
			experience += " yrs"
		}

		appData := map[string]interface{}{
			"id":             id,
			"name":           name,
			"jobId":          jobIDStr,
			"jobTitle":       jobTitle,
			"matchScore":     matchScore,
			"stage":          normalizedStage,
			"appliedDate":    appliedDate,
			"lastActive":     lastActive,
			"avatarInitials": initials,
			"avatarColor":    color,
			"experience":     experience,
			"location":       location,
			"currentRole":    currentRole,
			"expectedSalary": expectedSalary,
			"skills":         skills,
			"aiAnalysis":     aiAnalysis,
		}

		if interviewDate != "" {
			appData["interviewDate"] = interviewDate
		}

		applicants = append(applicants, appData)
	}

	if applicants == nil {
		applicants = []map[string]interface{}{}
	}

	c.JSON(http.StatusOK, applicants)
}

// ============================================================================
// 3. KANBAN DRAG & DROP STAGE UPDATER
// ============================================================================
func UpdateApplicantStage(c *gin.Context) {
	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}

	companyID := fmt.Sprintf("%v", companyIDContext)
	appID := c.Param("id")

	var input struct {
		Stage         string `json:"stage" binding:"required"`
		InterviewDate string `json:"interviewDate"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid pipeline payload."})
		return
	}

	ctx := context.Background()

	// Security: Verify company owns this application
	var isValid bool
	err := config.DB.QueryRow(ctx, `
           SELECT EXISTS (
              SELECT 1 FROM job_applications a
              JOIN jobs j ON a.job_id = j.id
              WHERE a.id = $1 AND j.company_id = $2
           )
        `, appID, companyID).Scan(&isValid)

	if err != nil || !isValid {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Unauthorized pipeline manipulation"})
		return
	}

	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Transaction failed"})
		return
	}
	defer tx.Rollback(ctx)

	_, err = tx.Exec(ctx, "UPDATE job_applications SET status = $1, updated_at = NOW() WHERE id = $2", input.Stage, appID)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to move candidate"})
		return
	}

	if input.InterviewDate != "" {
		_, err = tx.Exec(ctx, "UPDATE job_applications SET interview_date = $1, updated_at = NOW() WHERE id = $2", input.InterviewDate, appID)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to schedule interview"})
			return
		}
	}

	historyText := fmt.Sprintf("Candidate moved to the %s stage.", input.Stage)
	_, err = tx.Exec(ctx, "INSERT INTO application_history (application_id, event_type, event_text, event_date) VALUES ($1, 'recruiter_action', $2, NOW())", appID, historyText)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to write audit log"})
		return
	}

	if err = tx.Commit(ctx); err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to save pipeline update"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("Candidate successfully moved to %s", input.Stage),
	})
}

// ============================================================================
// 4. DOWNLOAD APPLICANT RESUME
// ============================================================================
func GetApplicantResume(c *gin.Context) {
	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}
	companyID := fmt.Sprintf("%v", companyIDContext)
	appID := c.Param("id")

	var documentsText string
	query := `
       SELECT COALESCE(a.documents::text, '[]') 
       FROM job_applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.id = $1 AND j.company_id = $2
    `
	err := config.DB.QueryRow(context.Background(), query, appID, companyID).Scan(&documentsText)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized or record not found"})
		return
	}

	var docs []string
	if err := json.Unmarshal([]byte(documentsText), &docs); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Resume metadata is invalid"})
		return
	}

	if len(docs) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No resume attached to this application."})
		return
	}

	fileUrl := docs[0]
	c.JSON(http.StatusOK, gin.H{"url": fileUrl})
}
