package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
)

// ============================================================================
// HELPER: UI Avatar Generator
// ============================================================================
func generateAvatarContext(name string) (string, string) {
	colors := []string{
		"bg-emerald-100 text-emerald-700",
		"bg-blue-100 text-blue-700",
		"bg-purple-100 text-purple-700",
		"bg-amber-100 text-amber-700",
		"bg-indigo-100 text-indigo-700",
		"bg-rose-100 text-rose-700",
	}

	words := strings.Fields(name)
	initials := ""
	if len(words) > 0 {
		initials += string(words[0][0])
		if len(words) > 1 {
			initials += string(words[len(words)-1][0])
		}
	}

	colorIndex := len(name) % len(colors)
	return strings.ToUpper(initials), colors[colorIndex]
}

// ============================================================================
// 1. FETCH ACTIVE JOBS FOR ATS DROPDOWN
// ============================================================================
func GetATSJobDropdown(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	query := `
		SELECT id, internal_id, title 
		FROM jobs 
		WHERE company_id = $1 AND status != 'Closed'
		ORDER BY created_at DESC
	`
	rows, err := config.DB.Query(context.Background(), query, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load jobs"})
		return
	}
	defer rows.Close()

	var jobs []map[string]string
	for rows.Next() {
		var id, internalID, title string
		if err := rows.Scan(&id, &internalID, &title); err == nil {
			jobs = append(jobs, map[string]string{
				"id":    id,
				"label": fmt.Sprintf("%s: %s", internalID, title),
			})
		}
	}

	if jobs == nil {
		jobs = []map[string]string{}
	}
	c.JSON(http.StatusOK, jobs)
}

// ============================================================================
// 2. FETCH ALL APPLICANTS FOR A SPECIFIC JOB
// ============================================================================
func GetJobApplicants(c *gin.Context) {
	companyID, exists := c.Get("companyID")
	if !exists {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}

	jobID := c.Param("jobId")

	query := `
		SELECT 
			a.id, u.full_name, 
			COALESCE(p.headline, 'Professional') as current_role, 
			COALESCE(p.experience::text, '0') as experience, 
			COALESCE(p.location, 'Remote') as location,
			COALESCE(p.expected_salary, 'Negotiable') as expected_salary,
			COALESCE(p.skills::json, '[]'::json) as skills,
			COALESCE(a.ai_analysis::json, '{"pros":[], "cons":[], "summary":"Awaiting AI analysis."}'::json) as ai_analysis,
			COALESCE(a.metadata->>'interview_date', '') as interview_date,
			a.status as stage, 
			COALESCE(a.match_score, 0) as match_score, 
			TO_CHAR(a.applied_at, 'Mon DD, YYYY') as applied_date,
			COALESCE(TO_CHAR(u.updated_at, 'Mon DD, YYYY'), 'Recently') as last_active,
			j.id as job_id,
			j.title as job_title
		FROM job_applications a
		JOIN users u ON a.user_id = u.id
		LEFT JOIN user_profiles p ON u.id = p.user_id
		JOIN jobs j ON a.job_id = j.id
		WHERE j.id = $1 AND j.company_id = $2
		ORDER BY a.match_score DESC, a.applied_at ASC
	`

	rows, err := config.DB.Query(context.Background(), query, jobID, companyID)
	if err != nil {
		fmt.Printf("[ATS FETCH ERROR]: %v\n", err)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to load pipeline data"})
		return
	}
	defer rows.Close()

	var applicants []map[string]interface{}

	for rows.Next() {
		var id, name, currentRole, experience, location, expectedSalary, interviewDate string
		var stage, appliedDate, lastActive, jobIDStr, jobTitle string
		var matchScore int
		var skillsBytes, aiAnalysisBytes []byte

		err := rows.Scan(
			&id, &name, &currentRole, &experience, &location, &expectedSalary,
			&skillsBytes, &aiAnalysisBytes, &interviewDate, &stage, &matchScore,
			&appliedDate, &lastActive, &jobIDStr, &jobTitle,
		)

		if err != nil {
			fmt.Printf("[ROW SCAN ERROR]: %v\n", err)
			continue
		}

		var skills []string
		json.Unmarshal(skillsBytes, &skills)

		var aiAnalysis map[string]interface{}
		json.Unmarshal(aiAnalysisBytes, &aiAnalysis)

		initials, color := generateAvatarContext(name)

		if !strings.Contains(experience, "yr") {
			experience += " yrs"
		}

		appData := map[string]interface{}{
			"id":             id,
			"name":           name,
			"jobId":          jobIDStr,
			"jobTitle":       jobTitle,
			"matchScore":     matchScore,
			"stage":          stage,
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

		// Only attach interview date if it exists to match the frontend interface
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
	companyID, _ := c.Get("companyID")
	appID := c.Param("id")

	var input struct {
		Stage         string `json:"stage" binding:"required,oneof=Sourced Screening Interview Offer Rejected"`
		InterviewDate string `json:"interviewDate"` // Optional: Set when moving to "Interview"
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

	// Update the stage
	_, err = tx.Exec(ctx, "UPDATE job_applications SET status = $1, updated_at = NOW() WHERE id = $2", input.Stage, appID)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to move candidate"})
		return
	}

	// Safely merge InterviewDate into the JSONB metadata column if provided
	if input.InterviewDate != "" {
		metaQuery := `
			UPDATE job_applications 
			SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{interview_date}', to_jsonb($1::text)) 
			WHERE id = $2
		`
		tx.Exec(ctx, metaQuery, input.InterviewDate, appID)
	}

	// Audit Trail
	historyText := fmt.Sprintf("Candidate moved to the %s stage.", input.Stage)
	_, err = tx.Exec(ctx, "INSERT INTO application_history (application_id, event_type, event_text, event_date) VALUES ($1, 'recruiter_action', $2, NOW())", appID, historyText)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to write audit log"})
		return
	}

	tx.Commit(ctx)
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("Candidate successfully moved to %s", input.Stage),
	})
}

// ============================================================================
// 4. DOWNLOAD APPLICANT RESUME
// ============================================================================
func GetApplicantResume(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	appID := c.Param("id")

	var documentsJSON []byte
	query := `
		SELECT a.documents 
		FROM job_applications a
		JOIN jobs j ON a.job_id = j.id
		WHERE a.id = $1 AND j.company_id = $2
	`
	err := config.DB.QueryRow(context.Background(), query, appID, companyID).Scan(&documentsJSON)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized or record not found"})
		return
	}

	var docs []string
	json.Unmarshal(documentsJSON, &docs)

	if len(docs) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No resume attached to this application."})
		return
	}

	// Future proofing: This is where you would generate an AWS S3 Signed URL.
	// For now, we return the raw path stored in the array.
	fileUrl := docs[0]

	c.JSON(http.StatusOK, gin.H{"url": fileUrl})
}
