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
