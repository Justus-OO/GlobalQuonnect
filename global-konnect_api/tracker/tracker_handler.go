package tracker

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"global-konnect-api/config"
	"net/http"

	"github.com/gin-gonic/gin"
	"google.golang.org/genai"
)

// 1. Fetch the Entire Pipeline
func GetPipeline(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	// This robust query merges Internal Jobs and Manual Jobs seamlessly,
	// and aggregates the history timeline into a JSON array in one trip!
	query := `
		SELECT 
			a.id, 
			COALESCE(j.company, a.manual_company) AS company,
			COALESCE(j.title, a.manual_role) AS role,
			COALESCE(j.location, a.manual_location) AS location,
			COALESCE(j.salary, a.manual_salary) AS salary,
			a.status,
			TO_CHAR(a.applied_at, 'YYYY-MM-DD') AS applied_date,
			a.match_score,
			COALESCE(j.logo_gradient, a.manual_logo_gradient) AS logo_gradient,
			a.next_step_title,
			TO_CHAR(a.next_step_date, 'YYYY-MM-DD"T"HH24:MI:SS') AS next_step_date,
			a.notes,
			COALESCE(a.documents::text, '[]'),
			COALESCE(
				(SELECT json_agg(json_build_object('type', event_type, 'text', event_text, 'date', TO_CHAR(event_date, 'YYYY-MM-DD'))) 
				 FROM application_history WHERE application_id = a.id), '[]'::json
			) AS history_json
		FROM job_applications a
		LEFT JOIN jobs j ON a.job_id = j.id
		WHERE a.user_id = $1
		ORDER BY a.applied_at DESC
	`

	rows, err := config.DB.Query(context.Background(), query, userIDStr)
	if err != nil {
		fmt.Printf("[TRACKER DB ERROR] Pipeline fetch failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load pipeline"))
		return
	}
	defer rows.Close()

	var apps []Application
	for rows.Next() {
		var app Application
		var nsTitle, nsDate string
		var docsBytes, historyBytes []byte

		err := rows.Scan(
			&app.ID, &app.Company, &app.Role, &app.Location, &app.Salary, &app.Status,
			&app.AppliedDate, &app.MatchScore, &app.LogoGradient, &nsTitle, &nsDate,
			&app.Notes, &docsBytes, &historyBytes,
		)
		if err != nil {
			fmt.Printf("[TRACKER SCAN ERROR]: %v\n", err)
			continue
		}

		// Handle Optional Next Steps safely
		if nsTitle != "" {
			app.NextStep = &NextStep{Title: nsTitle, Date: nsDate}
		}

		app.LastUpdate = "Recently" // In a real app, calculate time diff from last history event

		json.Unmarshal(docsBytes, &app.Documents)
		json.Unmarshal(historyBytes, &app.History)

		apps = append(apps, app)
	}

	if apps == nil {
		apps = []Application{}
	}
	c.JSON(http.StatusOK, apps)
}

// 2. Update Application Status (Drag & Drop or Button)
func UpdateStatus(c *gin.Context) {
	appID := c.Param("id")
	var input struct {
		Status string `json:"status" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("Invalid status payload"))
		return
	}

	ctx := context.Background()

	// 1. Safely start the transaction
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		fmt.Printf("[TRACKER DB ERROR] Failed to start transaction: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Database error"))
		return
	}

	// 2. Defer the rollback.
	// If tx.Commit(ctx) succeeds later, this silently does nothing.
	// If the function fails and returns early, this safely undoes any partial database writes.
	defer tx.Rollback(ctx)

	// 3. Update the status
	_, err = tx.Exec(ctx, "UPDATE job_applications SET status = $1 WHERE id = $2", input.Status, appID)
	if err != nil {
		fmt.Printf("[TRACKER DB ERROR] Failed to update status: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Database error"))
		return
	}

	// 4. Automatically insert an Activity History event
	historyText := fmt.Sprintf("Application moved to %s", input.Status)
	_, err = tx.Exec(ctx, "INSERT INTO application_history (application_id, event_type, event_text) VALUES ($1, 'system', $2)", appID, historyText)
	if err != nil {
		fmt.Printf("[TRACKER DB ERROR] Failed to log history: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to log history"))
		return
	}

	// 5. Commit the transaction
	err = tx.Commit(ctx)
	if err != nil {
		fmt.Printf("[TRACKER DB ERROR] Failed to commit transaction: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to save changes"))
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Status updated successfully"})
}

// 3. AI Interview Prep Generator
func GenerateAIPrep(c *gin.Context) {
	ctx := context.Background()
	var input struct {
		Company  string `json:"company"`
		Role     string `json:"role"`
		NextStep string `json:"nextStep"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("Invalid payload"))
		return
	}

	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		fmt.Printf("[AI PREP SDK ERROR] %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI offline"))
		return
	}

	prompt := fmt.Sprintf(`You are an elite technical recruiter providing interview prep. 
Company: %s
Role: %s
Upcoming Stage: %s

Provide a highly insightful, concise, 2-sentence strategy focusing on the likely culture of %s and the technical/behavioral focus for this specific interview stage. Be direct, actionable, and human.`,
		input.Company, input.Role, input.NextStep, input.Company)

	contents := []*genai.Content{{Parts: []*genai.Part{{Text: prompt}}}}
	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)

	if err != nil || len(result.Candidates) == 0 {
		c.JSON(http.StatusOK, gin.H{"prepText": "Focus on your core competencies and be ready to discuss times you demonstrated extreme ownership. Good luck!"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"prepText": result.Candidates[0].Content.Parts[0].Text,
	})
}
