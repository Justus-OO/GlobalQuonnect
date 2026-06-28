package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
)

// ============================================================================
// HELPER: AVATAR GENERATION
// ============================================================================
func generateAvatarContext(name string) (string, string) {
	colors := []string{
		"bg-emerald-100 text-emerald-700", "bg-blue-100 text-blue-700",
		"bg-purple-100 text-purple-700", "bg-amber-100 text-amber-700",
		"bg-indigo-100 text-indigo-700", "bg-rose-100 text-rose-700",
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
// 1. SEARCH TALENT (RESTRICTED TO COMPANY APPLICANTS ONLY)
// ============================================================================
func SearchTalent(c *gin.Context) {
	// 1. Get the Company ID to restrict data
	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: No company context found."})
		return
	}
	companyID := fmt.Sprintf("%v", companyIDContext)

	recruiterIDContext, _ := c.Get("userID")
	recruiterID := fmt.Sprintf("%v", recruiterIDContext)

	searchQuery := c.Query("q")
	status := c.Query("status")
	visaRequired := c.Query("visa")
	minExpStr := c.Query("minExperience")
	pool := c.Query("pool") // "Saved Profiles" or default

	// Base Query: NOW STRICTLY JOINED TO ONLY SHOW ACTUAL APPLICANTS FOR THIS COMPANY
	baseQuery := `
       SELECT DISTINCT
          u.id, u.full_name, 
          COALESCE(p.headline, 'Professional') as headline, 
          COALESCE(p.location, 'Remote') as location, 
          COALESCE(p.experience::text, '[]') as experience_raw, 
          COALESCE(p.skills::text, '[]') as skills_raw, 
          p.availability_status as status, 
          'Negotiable' as expected_salary,
          p.current_company,
          p.visa_required,
          p.education_summary as education,
          COALESCE(TO_CHAR(u.updated_at, 'Mon DD, YYYY'), 'Recently') as last_active,
          p.ai_summary,
          EXISTS(SELECT 1 FROM saved_candidates sc WHERE sc.candidate_id = u.id AND sc.recruiter_id = $1) as is_saved
       FROM users u
       JOIN user_profiles p ON u.id = p.user_id
       JOIN job_applications ja ON ja.user_id = u.id 
       JOIN jobs j ON ja.job_id = j.id`

	var joins []string
	var conditions []string

	// Arg 1 is recruiterID for the "is_saved" check
	// Arg 2 is the companyID to lock down the applicants
	args := []interface{}{recruiterID, companyID}
	conditions = append(conditions, "j.company_id = $2")
	argID := 3

	// Pool Filter
	if pool == "Saved Profiles" {
		joins = append(joins, fmt.Sprintf("JOIN saved_candidates sc_filter ON sc_filter.candidate_id = u.id AND sc_filter.recruiter_id = $%d", argID))
		args = append(args, recruiterID)
		argID++
	}

	// Keyword Search Filter
	if searchQuery != "" {
		conditions = append(conditions, fmt.Sprintf("(u.full_name ILIKE $%d OR p.skills::text ILIKE $%d OR p.headline ILIKE $%d)", argID, argID, argID))
		args = append(args, "%"+searchQuery+"%")
		argID++
	}

	// Availability Status Filter
	if status != "" && status != "All" {
		conditions = append(conditions, fmt.Sprintf("p.availability_status = $%d", argID))
		args = append(args, status)
		argID++
	}

	// Visa Filter
	if visaRequired == "No Sponsorship Needed" {
		conditions = append(conditions, "p.visa_required = false")
	} else if visaRequired == "Requires Visa" {
		conditions = append(conditions, "p.visa_required = true")
	}

	// Experience Filter
	if minExpStr != "" && minExpStr != "0" {
		if minExp, err := strconv.Atoi(minExpStr); err == nil {
			conditions = append(conditions, fmt.Sprintf("p.years_of_experience >= $%d", argID))
			args = append(args, minExp)
			argID++
		}
	}

	// Assemble final query
	finalQuery := baseQuery + " " + strings.Join(joins, " ")
	if len(conditions) > 0 {
		finalQuery += " WHERE " + strings.Join(conditions, " AND ")
	}
	finalQuery += " LIMIT 50"

	rows, err := config.DB.Query(context.Background(), finalQuery, args...)
	if err != nil {
		fmt.Printf("[CRITICAL ERROR] SearchTalent SQL Failed: %v\n", err)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to load candidates"})
		return
	}
	defer rows.Close()

	var candidates []map[string]interface{}
	for rows.Next() {
		var id, name, headline, location, statusStr, salary, currentCompany, education, lastActive, aiSummary string
		var expStr, skillsStr string
		var visaReq, isSaved bool

		err := rows.Scan(
			&id, &name, &headline, &location, &expStr, &skillsStr, &statusStr,
			&salary, &currentCompany, &visaReq, &education, &lastActive, &aiSummary, &isSaved,
		)
		if err != nil {
			continue
		}

		var skills []string
		json.Unmarshal([]byte(skillsStr), &skills)

		var expArr []interface{}
		json.Unmarshal([]byte(expStr), &expArr)

		initials, color := generateAvatarContext(name)

		candidates = append(candidates, map[string]interface{}{
			"id":             id,
			"name":           name,
			"headline":       headline,
			"location":       location,
			"experience":     len(expArr),
			"skills":         skills,
			"status":         statusStr,
			"expectedSalary": salary,
			"currentCompany": currentCompany,
			"visaRequired":   visaReq,
			"education":      education,
			"lastActive":     lastActive,
			"aiSummary":      aiSummary,
			"avatarInitials": initials,
			"avatarColor":    color,
			"matchScore":     85 + (len(skills) % 15),
			"isSaved":        isSaved,
		})
	}

	if candidates == nil {
		candidates = []map[string]interface{}{}
	}

	c.JSON(http.StatusOK, candidates)
}

func ToggleSaveCandidate(c *gin.Context) {
	recruiterID, _ := c.Get("userID")
	candidateID := c.Param("id")

	ctx := context.Background()
	var exists bool

	err := config.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM saved_candidates WHERE recruiter_id=$1 AND candidate_id=$2)", recruiterID, candidateID).Scan(&exists)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	if exists {
		if _, err := config.DB.Exec(ctx, "DELETE FROM saved_candidates WHERE recruiter_id=$1 AND candidate_id=$2", recruiterID, candidateID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unsave candidate"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"saved": false})
	} else {
		if _, err := config.DB.Exec(ctx, "INSERT INTO saved_candidates (recruiter_id, candidate_id) VALUES ($1, $2)", recruiterID, candidateID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save candidate"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"saved": true})
	}
}
func InviteCandidate(c *gin.Context) {
	recruiterID, _ := c.Get("userID")
	candidateID := c.Param("id")
	recruiterIDStr := fmt.Sprintf("%v", recruiterID)

	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: No company context found"})
		return
	}
	companyID := fmt.Sprintf("%v", companyIDContext)

	var payload struct {
		JobID string `json:"jobId" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Job ID required. Expected format: {\"jobId\": \"...\"}"})
		return
	}

	// 1. Get job title for the invite message
	var jobTitle string
	err := config.DB.QueryRow(context.Background(), "SELECT title FROM jobs WHERE id=$1 AND company_id=$2", payload.JobID, companyID).Scan(&jobTitle)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized or invalid job"})
		return
	}

	// 2. The invite text
	inviteText := fmt.Sprintf("Hi! Your profile stood out to us, and I'd like to invite you to apply for our open %s role. Let me know if you are open to a quick chat!", jobTitle)

	// 3. Call the unified utility function (Pass recruiterIDStr as the 'sender' ID)
	err = InviteToATSAndChat(context.Background(), candidateID, payload.JobID, inviteText, companyID, recruiterIDStr)

	if err != nil {
		fmt.Printf("[SOURCING ERROR] Failed to invite: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Candidate added to pipeline and message sent successfully"})
}
