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

// ============================================================================
// HELPER: UI Avatar Generator
// ============================================================================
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
// 1. ADVANCED TALENT SEARCH ENGINE
// ============================================================================
func SearchTalent(c *gin.Context) {
	recruiterID, exists := c.Get("userID")
	if !exists {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	searchQuery := c.Query("q")
	status := c.Query("status")
	visaRequired := c.Query("visa")
	minExpStr := c.Query("minExperience")
	pool := c.Query("pool")

	// Updated baseQuery with strict casting
	baseQuery := `
       SELECT 
          u.id, u.full_name, 
          COALESCE(p.headline, 'Professional') as headline, 
          COALESCE(p.location, 'Remote') as location, 
          COALESCE(p.experience, 0)::int as experience, 
          COALESCE(p.skills, '[]'::jsonb)::jsonb as skills, 
          COALESCE(p.availability_status, 'Passive') as status, 
          COALESCE(p.expected_salary, 'Negotiable') as expected_salary,
          COALESCE(p.current_company, 'Independent') as current_company,
          COALESCE(p.visa_required, false) as visa_required,
          COALESCE(p.education_summary, 'Not specified') as education,
          COALESCE(TO_CHAR(u.updated_at, 'Mon DD, YYYY'), 'Recently') as last_active,
          COALESCE(p.ai_summary, 'Strong potential candidate.') as ai_summary,
          EXISTS(SELECT 1 FROM saved_candidates sc WHERE sc.candidate_id = u.id AND sc.recruiter_id = $1) as is_saved
       FROM users u
       JOIN user_profiles p ON u.id = p.user_id`

	var joins []string
	var conditions []string
	args := []interface{}{recruiterID}
	argID := 2

	// 2. Add Dynamic Joins
	if pool == "Saved Profiles" {
		joins = append(joins, fmt.Sprintf("JOIN saved_candidates sc_filter ON sc_filter.candidate_id = u.id AND sc_filter.recruiter_id = $%d", argID))
		args = append(args, recruiterID)
		argID++
	}

	// 3. Add Dynamic Filters (Conditions)
	conditions = append(conditions, "p.is_searchable = true")

	if searchQuery != "" {
		conditions = append(conditions, fmt.Sprintf("(u.full_name ILIKE $%d OR p.skills::text ILIKE $%d OR p.headline ILIKE $%d)", argID, argID, argID))
		args = append(args, "%"+searchQuery+"%")
		argID++
	}

	if status != "" && status != "All" {
		conditions = append(conditions, fmt.Sprintf("p.availability_status = $%d", argID))
		args = append(args, status)
		argID++
	}

	if visaRequired == "No Sponsorship Needed" {
		conditions = append(conditions, "p.visa_required = false")
	} else if visaRequired == "Requires Visa" {
		conditions = append(conditions, "p.visa_required = true")
	}

	if minExpStr != "" && minExpStr != "0" {
		if minExp, err := strconv.Atoi(minExpStr); err == nil {
			conditions = append(conditions, fmt.Sprintf("p.experience >= $%d", argID))
			args = append(args, minExp)
			argID++
		}
	}

	// 4. Assemble final query string
	finalQuery := baseQuery + " " + strings.Join(joins, " ") + " WHERE " + strings.Join(conditions, " AND ") + " LIMIT 50"

	// 5. Execute with debug logging
	rows, err := config.DB.Query(context.Background(), finalQuery, args...)
	if err != nil {
		fmt.Printf("[CRITICAL ERROR] SQL Query Failed: %v | Query: %s\n", err, finalQuery)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Database error: " + err.Error()})
		return
	}
	defer rows.Close()

	var candidates []map[string]interface{}
	for rows.Next() {
		var id, name, headline, location, statusStr, salary, currentCompany, education, lastActive, aiSummary string
		var experience int
		var visaReq, isSaved bool
		var skillsBytes []byte

		err := rows.Scan(
			&id, &name, &headline, &location, &experience, &skillsBytes, &statusStr,
			&salary, &currentCompany, &visaReq, &education, &lastActive, &aiSummary, &isSaved,
		)
		if err != nil {
			fmt.Printf("[ERROR] Row Scan Failed: %v\n", err)
			continue
		}

		var skills []string
		json.Unmarshal(skillsBytes, &skills)
		initials, color := generateAvatarContext(name)

		candidates = append(candidates, map[string]interface{}{
			"id": id, "name": name, "headline": headline, "location": location,
			"experience": experience, "skills": skills, "status": statusStr,
			"expectedSalary": salary, "currentCompany": currentCompany,
			"visaRequired": visaReq, "education": education,
			"lastActive": lastActive, "aiSummary": aiSummary,
			"avatarInitials": initials, "avatarColor": color,
			"matchScore": 85 + (len(skills) % 15),
			"isSaved":    isSaved,
		})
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
