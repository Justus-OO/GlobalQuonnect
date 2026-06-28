package tracker

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"

	"global-konnect-api/config"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"google.golang.org/genai"
)

// GetPipeline fetches the entire application pipeline for the logged-in user
func GetPipeline(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	// Log application tracking access
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        "APPLICATION_TRACKING",
			Status:      notifications.ActivityStatusSuccess,
			Description: "Accessing application pipeline",
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	// FIX 1: Join the 'companies' table to get the actual company name
	query := `
       SELECT 
          a.id, 
          COALESCE(c.name, a.metadata->>'company', 'Confidential Company') AS company,
          COALESCE(j.title, a.metadata->>'role', 'Untitled Role') AS role,
          COALESCE(j.location, a.metadata->>'location', 'Remote') AS location,
          COALESCE(j.salary, a.metadata->>'salary', 'Competitive') AS salary,
          a.status,
          TO_CHAR(a.applied_at, 'YYYY-MM-DD') AS applied_date,
          COALESCE(a.match_score, 85) AS match_score,
          COALESCE(j.logo_gradient, 'from-slate-400 to-slate-600') AS logo_gradient,
          COALESCE(a.stage, 'Screening') AS next_step_title,
          TO_CHAR(a.interview_date, 'YYYY-MM-DD"T"HH24:MI:SS') AS next_step_date,
          COALESCE(a.notes, ''),
          COALESCE(a.documents::text, '[]'),
          COALESCE(
             (SELECT json_agg(json_build_object('type', event_type, 'text', event_text, 'date', TO_CHAR(event_date, 'YYYY-MM-DD')) ORDER BY event_date DESC) 
              FROM application_history WHERE application_id = a.id), '[]'::json
          ) AS history_json
       FROM job_applications a
       LEFT JOIN jobs j ON a.job_id = j.id
       LEFT JOIN companies c ON j.company_id = c.id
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
		var appliedDate, nsTitle, nsDate, rawStatus *string
		var docsBytes, historyBytes []byte

		err := rows.Scan(
			&app.ID, &app.Company, &app.Role, &app.Location, &app.Salary, &rawStatus,
			&appliedDate, &app.MatchScore, &app.LogoGradient, &nsTitle, &nsDate,
			&app.Notes, &docsBytes, &historyBytes,
		)
		if err != nil {
			fmt.Printf("[TRACKER SCAN ERROR]: %v\n", err)
			continue
		}

		app.AppliedDate = appliedDate

		// FIX 2: Normalize the Recruiter ATS Status to match the Seeker Kanban Columns
		app.Status = "Applied" // Default fallback
		if rawStatus != nil {
			switch strings.ToLower(*rawStatus) {
			case "saved":
				app.Status = "Saved"
			case "applied", "new", "sourced", "screening":
				// If a recruiter is screening them, the seeker still sees it as "Applied"
				app.Status = "Applied"
			case "interview", "interviewing":
				app.Status = "Interviewing"
			case "offer", "offered":
				app.Status = "Offered"
			case "rejected", "closed":
				app.Status = "Rejected"
			default:
				app.Status = *rawStatus // Fallback if it somehow matches perfectly
			}
		}

		if nsTitle != nil && *nsTitle != "" {
			app.NextStep = &NextStep{Title: *nsTitle}
			if nsDate != nil {
				app.NextStep.Date = *nsDate
			}
		}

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

// ==========================================
// 3. PIPELINE UPDATES
// ==========================================

func UpdateStatus(c *gin.Context) {
	appID := c.Param("id")

	var input struct {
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
	defer tx.Rollback(ctx)

	// Note: We use 'status' here which aligns with the seeker tracker view
	_, err = tx.Exec(ctx, "UPDATE job_applications SET status = $1, updated_at = NOW() WHERE id = $2", input.Status, appID)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Database error"))
		return
	}

	historyText := fmt.Sprintf("Application moved to %s", input.Status)
	_, err = tx.Exec(ctx, "INSERT INTO application_history (application_id, event_type, event_text, event_date) VALUES ($1, 'system', $2, NOW())", appID, historyText)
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

// ==========================================
// 4. AI PREP GENERATION
// ==========================================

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

	apiKey := config.Get("GEMINI_API_KEY", "")
	if len(apiKey) < 10 {
		fmt.Println("[AI ERROR] Gemini API Key is missing or invalid in system_configs")
		c.JSON(http.StatusOK, gin.H{"prepText": "Focus on your core competencies and be ready to discuss times you demonstrated extreme ownership. Good luck!"})
		return
	}

	client, err := genai.NewClient(ctx, &genai.ClientConfig{APIKey: apiKey})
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
		c.JSON(http.StatusOK, gin.H{"prepText": "Focus on your core competencies and be ready to discuss times you demonstrated extreme ownership. Good luck!"})
		return
	}

	var response map[string]string
	jsonText := result.Candidates[0].Content.Parts[0].Text

	if err := json.Unmarshal([]byte(jsonText), &response); err != nil {
		fmt.Printf("[AI PARSE ERROR]: %v\n", err)
		c.JSON(http.StatusOK, gin.H{"prepText": "Be prepared to demonstrate your technical depth and alignment with the company's core values."})
		return
	}

	c.JSON(http.StatusOK, response)
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
