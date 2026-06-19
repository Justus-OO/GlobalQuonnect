package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"global-konnect-api/config"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

//func generateAvatarContext(name string) (string, string) {
//	colors := []string{
//		"bg-emerald-100 text-emerald-700", "bg-blue-100 text-blue-700",
//		"bg-purple-100 text-purple-700", "bg-amber-100 text-amber-700",
//		"bg-indigo-100 text-indigo-700", "bg-rose-100 text-rose-700",
//	}
//
//	words := strings.Fields(name)
//	initials := ""
//	if len(words) > 0 {
//		initials += string(words[0][0])
//		if len(words) > 1 {
//			initials += string(words[len(words)-1][0])
//		}
//	}
//	colorIndex := len(name) % len(colors)
//	return strings.ToUpper(initials), colors[colorIndex]
//}

// ============================================================================
// 1. ADVANCED TALENT SEARCH ENGINE (FULLY RESTORED)
// ============================================================================
func SearchTalent(c *gin.Context) {
	recruiterIDContext, exists := c.Get("userID")
	if !exists {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	recruiterID := fmt.Sprintf("%v", recruiterIDContext)

	searchQuery := c.Query("q")
	status := c.Query("status")
	visaRequired := c.Query("visa")
	minExpStr := c.Query("minExperience")
	pool := c.Query("pool")

	// Base Query now safely uses all your newly added columns
	baseQuery := `
       SELECT 
          u.id, u.full_name, 
          COALESCE(p.headline, 'Professional') as headline, 
          COALESCE(p.location, 'Remote') as location, 
          COALESCE(p.experience::text, '[]') as experience_raw, 
          COALESCE(p.skills::text, '[]') as skills_raw, 
          p.availability_status as status, 
          COALESCE(p.expected_salary, 'Negotiable') as expected_salary,
          p.current_company,
          p.visa_required,
          p.education_summary as education,
          COALESCE(TO_CHAR(u.updated_at, 'Mon DD, YYYY'), 'Recently') as last_active,
          p.ai_summary,
          EXISTS(SELECT 1 FROM saved_candidates sc WHERE sc.candidate_id = u.id AND sc.recruiter_id = $1) as is_saved
       FROM users u
       JOIN user_profiles p ON u.id = p.user_id`

	var joins []string
	var conditions []string
	args := []interface{}{recruiterID}
	argID := 2

	// 1. Pool Filter
	if pool == "Saved Profiles" {
		joins = append(joins, fmt.Sprintf("JOIN saved_candidates sc_filter ON sc_filter.candidate_id = u.id AND sc_filter.recruiter_id = $%d", argID))
		args = append(args, recruiterID)
		argID++
	}

	// 2. Privacy Filter (Crucial)
	conditions = append(conditions, "p.is_searchable = true")

	// 3. Keyword Search Filter
	if searchQuery != "" {
		conditions = append(conditions, fmt.Sprintf("(u.full_name ILIKE $%d OR p.skills::text ILIKE $%d OR p.headline ILIKE $%d)", argID, argID, argID))
		args = append(args, "%"+searchQuery+"%")
		argID++
	}

	// 4. Availability Status Filter
	if status != "" && status != "All" {
		conditions = append(conditions, fmt.Sprintf("p.availability_status = $%d", argID))
		args = append(args, status)
		argID++
	}

	// 5. Visa Filter
	if visaRequired == "No Sponsorship Needed" {
		conditions = append(conditions, "p.visa_required = false")
	} else if visaRequired == "Requires Visa" {
		conditions = append(conditions, "p.visa_required = true")
	}

	// 6. Experience Filter (Using the new INT column)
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
			fmt.Printf("[ERROR] Row Scan Failed: %v\n", err)
			continue
		}

		// Parse JSON safely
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
			"experience":     len(expArr), // Fallback for UI display based on JSON array length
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

// ============================================================================
// 2. TOGGLE SAVED CANDIDATE
// ============================================================================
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
		config.DB.Exec(ctx, "DELETE FROM saved_candidates WHERE recruiter_id=$1 AND candidate_id=$2", recruiterID, candidateID)
		c.JSON(http.StatusOK, gin.H{"saved": false})
	} else {
		config.DB.Exec(ctx, "INSERT INTO saved_candidates (recruiter_id, candidate_id) VALUES ($1, $2)", recruiterID, candidateID)
		c.JSON(http.StatusOK, gin.H{"saved": true})
	}
}

// ============================================================================
// 3. SEND JOB INVITE TO CANDIDATE
// ============================================================================
func InviteCandidate(c *gin.Context) {
	recruiterID, _ := c.Get("userID")
	candidateID := c.Param("id")

	var payload struct {
		JobID string `json:"jobId" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Job ID required"})
		return
	}

	ctx := context.Background()

	// Verify ownership of the job
	var validJob bool
	err := config.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM jobs WHERE id=$1 AND recruiter_id=$2)", payload.JobID, recruiterID).Scan(&validJob)
	if err != nil || !validJob {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized or invalid job"})
		return
	}

	// Insert Notification/Invite (Adapt table name to your DB structure)
	query := `
       INSERT INTO messages (sender_id, receiver_id, job_context_id, content, type, created_at)
       VALUES ($1, $2, $3, 'You have been invited to apply for an open role that matches your profile.', 'JOB_INVITE', NOW())
    `
	config.DB.Exec(ctx, query, recruiterID, candidateID, payload.JobID)

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Invite sent successfully"})
}
