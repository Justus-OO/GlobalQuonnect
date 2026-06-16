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

	query := `
       SELECT 
          a.id, 
          COALESCE(j.company, a.manual_company, 'Unknown') AS company,
          COALESCE(j.title, a.manual_role, 'Unknown') AS role,
          COALESCE(j.location, a.manual_location, '') AS location,
          COALESCE(j.salary, a.manual_salary, '') AS salary,
          a.status,
          TO_CHAR(a.applied_at, 'YYYY-MM-DD') AS applied_date,
          COALESCE(j.match_score, a.match_score, 0) AS match_score,
          COALESCE(j.logo_gradient, a.manual_logo_gradient, 'from-slate-400 to-slate-600') AS logo_gradient,
          a.next_step_title,
          TO_CHAR(a.next_step_date, 'YYYY-MM-DD"T"HH24:MI:SS') AS next_step_date,
          COALESCE(a.notes, ''),
          COALESCE(a.documents::text, '[]'),
          COALESCE(
             (SELECT json_agg(json_build_object('type', event_type, 'text', event_text, 'date', TO_CHAR(event_date, 'YYYY-MM-DD')) ORDER BY event_date DESC) 
              FROM application_history WHERE application_id = a.id), '[]'::json
          ) AS history_json
       FROM job_applications a
       LEFT JOIN jobs j ON a.job_id = j.id
       WHERE a.user_id = $1
       ORDER BY COALESCE(a.updated_at, a.applied_at, NOW()) DESC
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
		// Use pointers to safely catch potential NULLs from the database
		var appliedDate, nsTitle, nsDate *string
		var docsBytes, historyBytes []byte

		err := rows.Scan(
			&app.ID, &app.Company, &app.Role, &app.Location, &app.Salary, &app.Status,
			&appliedDate, &app.MatchScore, &app.LogoGradient, &nsTitle, &nsDate,
			&app.Notes, &docsBytes, &historyBytes,
		)
		if err != nil {
			fmt.Printf("[TRACKER SCAN ERROR]: %v\n", err)
			continue
		}

		app.AppliedDate = appliedDate

		if nsTitle != nil && *nsTitle != "" {
			app.NextStep = &NextStep{Title: *nsTitle}
			if nsDate != nil {
				app.NextStep.Date = *nsDate
			}
		}

		// Dynamically pull relative time from history or default
		app.LastUpdate = "Recently updated"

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
		// oneof enforces strict Enum validation natively in Gin
		Status string `json:"status" binding:"required,oneof=Saved Applied Interviewing Offered Rejected"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid or unrecognized pipeline status"})
		return
	}

	ctx := context.Background()

	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Database error"))
		return
	}
	defer tx.Rollback(ctx) // Silently catches panics/errors safely

	_, err = tx.Exec(ctx, "UPDATE job_applications SET status = $1, updated_at = NOW() WHERE id = $2", input.Status, appID)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Database error"))
		return
	}

	historyText := fmt.Sprintf("Application moved to %s", input.Status)
	_, err = tx.Exec(ctx, "INSERT INTO application_history (application_id, event_type, event_text) VALUES ($1, 'system', $2)", appID, historyText)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to log history"))
		return
	}

	if err = tx.Commit(ctx); err != nil {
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
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI offline"))
		return
	}

	prompt := fmt.Sprintf(`You are an elite technical recruiter providing interview prep. 
Company: %s
Role: %s
Upcoming Stage: %s

Provide a highly insightful, concise, 2-sentence strategy focusing on the likely culture of %s and the technical/behavioral focus for this specific interview stage. Be direct, actionable, and human.`,
		input.Company, input.Role, input.NextStep, input.Company)

	// Strict JSON Schema Enforcement guarantees the frontend won't break
	configObj := &genai.GenerateContentConfig{
		ResponseMIMEType: "application/json",
		ResponseSchema: &genai.Schema{
			Type: genai.TypeObject,
			Properties: map[string]*genai.Schema{
				"prepText": {Type: genai.TypeString},
			},
			Required: []string{"prepText"},
		},
	}

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", []*genai.Content{{Parts: []*genai.Part{{Text: prompt}}}}, configObj)

	if err != nil || len(result.Candidates) == 0 {
		// Safe fallback mechanism
		c.JSON(http.StatusOK, gin.H{"prepText": "Focus on your core competencies and be ready to discuss times you demonstrated extreme ownership. Good luck!"})
		return
	}

	var response map[string]string
	json.Unmarshal([]byte(result.Candidates[0].Content.Parts[0].Text), &response)

	c.JSON(http.StatusOK, response)
}
