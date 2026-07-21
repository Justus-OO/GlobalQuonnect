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

type AIScreeningResult struct {
	MatchScore           int      `json:"match_score"`
	Summary              string   `json:"summary"`
	Strengths            []string `json:"strengths"`
	GapsAndWeaknesses    []string `json:"gaps_and_weaknesses"`
	RecommendedQuestions []string `json:"recommended_questions"`
	AutomatedAction      string   `json:"automated_action"`
}

func AnalyzeApplicant(c *gin.Context) {
	appID := c.Param("id")

	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized access"})
		return
	}
	companyID := fmt.Sprintf("%v", companyIDContext)

	// Security Check
	var isValid bool
	err := config.DB.QueryRow(c.Request.Context(), `
        SELECT EXISTS (
            SELECT 1 FROM job_applications a
            JOIN jobs j ON a.job_id = j.id
            WHERE a.id = $1 AND j.company_id = $2
        )
    `, appID, companyID).Scan(&isValid)

	if err != nil || !isValid {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Unauthorized access"})
		return
	}

	// --- FIX IS HERE ---
	// Instead of using c.Request.Context() which dies if the request drops,
	// we use context.Background() to ensure the AI task completes
	// even if the HTTP connection experiences latency.
	result, err := ProcessApplicationWithAI(context.Background(), appID)

	if err != nil {
		fmt.Printf("[AI ENGINE ERROR]: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to analyze candidate."})
		return
	}

	c.JSON(http.StatusOK, result)
}

// ProcessApplicationWithAI orchestrates DB context fetching, prompt compilation, and DB commits
func ProcessApplicationWithAI(ctx context.Context, applicationID string) (*AIScreeningResult, error) {
	var jobTitle, jobRequirements, candidateName, candidateRole, candidateSkills, candidateExperience string

	contextQuery := `
		SELECT j.title, COALESCE(j.requirements::text, ''), u.full_name, 
		       COALESCE(p.headline, 'Professional'), COALESCE(p.skills::text, '[]'), COALESCE(p.experience::text, '0')
		FROM job_applications a
		JOIN jobs j ON a.job_id = j.id
		JOIN users u ON a.user_id = u.id
		LEFT JOIN user_profiles p ON u.id = p.user_id
		WHERE a.id = $1
	`
	err := config.DB.QueryRow(ctx, contextQuery, applicationID).Scan(
		&jobTitle, &jobRequirements, &candidateName, &candidateRole, &candidateSkills, &candidateExperience,
	)
	if err != nil {
		return nil, fmt.Errorf("failed fetching context: %w", err)
	}

	var systemPrompt, userTemplate string
	templateQuery := `SELECT system_prompt, user_prompt_template FROM ai_prompt_templates WHERE purpose = 'ats_candidate_screening'`
	err = config.DB.QueryRow(ctx, templateQuery).Scan(&systemPrompt, &userTemplate)
	if err != nil {
		return nil, fmt.Errorf("failed fetching prompt template (ensure you ran the SQL insert): %w", err)
	}

	replacer := strings.NewReplacer(
		"{{job_title}}", jobTitle,
		"{{job_requirements}}", jobRequirements,
		"{{candidate_name}}", candidateName,
		"{{candidate_role}}", candidateRole,
		"{{candidate_skills}}", candidateSkills,
		"{{candidate_experience}}", candidateExperience,
		"{{exchange_rate}}", fmt.Sprintf("%.2f", config.GetFloat("FX_RATE_USD_TO_KES", 130)),
	)
	compiledUserPrompt := replacer.Replace(userTemplate)

	// Call the Gemini Client from llm_client.go
	llmResponseJSON, err := CallLLMProvider(ctx, systemPrompt, compiledUserPrompt)
	if err != nil {
		return nil, fmt.Errorf("llm processing failure: %w", err)
	}

	var result AIScreeningResult
	if err := json.Unmarshal([]byte(llmResponseJSON), &result); err != nil {
		return nil, fmt.Errorf("failed to parse structured response validation: %w", err)
	}

	tx, err := config.DB.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	insightQuery := `
		INSERT INTO ai_application_insights (application_id, match_score, summary, strengths, gaps_and_weaknesses, recommended_questions, automated_action)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		ON CONFLICT (application_id) DO UPDATE 
		SET match_score = EXCLUDED.match_score, 
		    summary = EXCLUDED.summary, 
		    strengths = EXCLUDED.strengths, 
		    gaps_and_weaknesses = EXCLUDED.gaps_and_weaknesses, 
		    recommended_questions = EXCLUDED.recommended_questions, 
		    automated_action = EXCLUDED.automated_action, 
		    processed_at = NOW()
	`
	strengthsJSON, _ := json.Marshal(result.Strengths)
	gapsJSON, _ := json.Marshal(result.GapsAndWeaknesses)
	questionsJSON, _ := json.Marshal(result.RecommendedQuestions)

	_, err = tx.Exec(ctx, insightQuery, applicationID, result.MatchScore, result.Summary, strengthsJSON, gapsJSON, questionsJSON, result.AutomatedAction)
	if err != nil {
		return nil, fmt.Errorf("failed to commit analysis metrics: %w", err)
	}

	_, err = tx.Exec(ctx, "UPDATE job_applications SET match_score = $1 WHERE id = $2", result.MatchScore, applicationID)

	if result.AutomatedAction == "AUTO_ADVANCE" {
		_, err = tx.Exec(ctx, "UPDATE job_applications SET status = 'Screening' WHERE id = $1 AND status IN ('Applied', 'New', 'Sourced')", applicationID)
		if err == nil {
			historyText := "AI Engine automatically advanced candidate to Screening based on high match index."
			tx.Exec(ctx, "INSERT INTO application_history (application_id, event_type, event_text, event_date) VALUES ($1, 'ai_action', $2, NOW())", applicationID, historyText)
		}
	}

	err = tx.Commit(ctx)
	return &result, err
}
func AutoSourceCandidates(c *gin.Context) {
	userID, _ := c.Get("userID")
	role, _ := c.Get("role")

	// DEBUG LOG
	fmt.Printf("[DEBUG] Accessing AutoSource. UserID: %v | Role: %v\n", userID, role)

	companyIDContext, exists := c.Get("companyID")
	if !exists || companyIDContext == nil {
		fmt.Println("[DEBUG] Authorization failed: No companyID in context")
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	companyID := fmt.Sprintf("%v", companyIDContext)

	var payload struct {
		JobID string `json:"jobId" binding:"required"`
	}
	if err := c.ShouldBindJSON(&payload); err != nil {
		fmt.Printf("[AUTO-SOURCE BIND ERROR] %v\n", err)
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Job ID required"})
		return
	}

	ctx := context.Background()

	// 1. Security: Ensure the job belongs to this company
	// FIX: Using 'about' instead of 'description' based on your database schema
	var title, desc string
	err := config.DB.QueryRow(ctx, "SELECT title, about FROM jobs WHERE id=$1 AND company_id=$2", payload.JobID, companyID).Scan(&title, &desc)
	if err != nil {
		fmt.Printf("[SECURITY BLOCK] Job lookup failed. JobID: %s, Error: %v\n", payload.JobID, err)
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Job not found or does not belong to your company"})
		return
	}

	// 2. Get 20 potential candidates
	// FIX: Added COALESCE to prevent null scan errors if a user has no skills saved
	rows, err := config.DB.Query(ctx, "SELECT u.id, u.full_name, COALESCE(p.skills::text, '[]') FROM users u JOIN user_profiles p ON u.id = p.user_id LIMIT 20")
	if err != nil {
		fmt.Printf("[DB ERROR] Failed to fetch candidate pool: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch candidate pool"})
		return
	}
	defer rows.Close()

	var candidates []map[string]interface{}
	for rows.Next() {
		var id, name, skills string
		if err := rows.Scan(&id, &name, &skills); err == nil {
			candidates = append(candidates, map[string]interface{}{"id": id, "name": name, "skills": skills})
		}
	}
	candJSON, _ := json.Marshal(candidates)

	// 3. Get Template and Call LLM
	var system, userTmpl string
	err = config.DB.QueryRow(ctx, "SELECT system_prompt, user_prompt_template FROM ai_prompt_templates WHERE purpose = 'ai_auto_source'").Scan(&system, &userTmpl)
	if err != nil {
		fmt.Printf("[DB ERROR] Failed to fetch AI template: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "AI prompt template not configured"})
		return
	}

	prompt := strings.NewReplacer(
		"{{job_title}}", title,
		"{{job_description}}", desc,
		"{{candidates_list}}", string(candJSON),
		"{{exchange_rate}}", fmt.Sprintf("%.2f", config.GetFloat("FX_RATE_USD_TO_KES", 130)),
	).Replace(userTmpl)

	resp, err := CallLLMProvider(ctx, system, prompt)
	if err != nil {
		fmt.Printf("[AI ERROR] LLM Provider failed: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "AI provider failed to respond"})
		return
	}

	var aiResult struct {
		SelectedIDs []string `json:"selected_candidate_ids"`
		Message     string   `json:"outreach_message"`
	}
	if err := json.Unmarshal([]byte(resp), &aiResult); err != nil {
		fmt.Printf("[AI PARSE ERROR] Failed to parse JSON from AI: %v\nResponse payload: %s\n", err, resp)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to parse AI response"})
		return
	}

	// 4. Auto-Invite Loop
	// We use "SYSTEM_AUTO" as the senderID so the messaging engine knows this came from the AI
	invitedCount := 0
	for _, candidateID := range aiResult.SelectedIDs {
		err := InviteToATSAndChat(ctx, candidateID, payload.JobID, aiResult.Message, companyID, "SYSTEM_AUTO")
		if err == nil {
			invitedCount++
		} else {
			fmt.Printf("[AUTO-SOURCE ERROR] Failed to invite user %s: %v\n", candidateID, err)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"status":        "Source completed",
		"invited_count": invitedCount,
		"message":       fmt.Sprintf("Successfully invited %d candidates using AI.", invitedCount),
	})
}
