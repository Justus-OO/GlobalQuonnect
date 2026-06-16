package jobs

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

// 1. Fetch & Filter Jobs
func GetJobs(c *gin.Context) {
	searchQuery := c.Query("search")
	locationQuery := c.Query("location")
	filterQuery := c.Query("filter") // Catch React's filter chips

	// Build the dynamic WHERE clause
	whereClause := "WHERE ($1 = '' OR title ILIKE '%' || $1 || '%' OR company ILIKE '%' || $1 || '%') AND ($2 = '' OR location ILIKE '%' || $2 || '%')"

	if filterQuery == "Visa Sponsored" {
		whereClause += " AND sponsorship = true"
	} else if filterQuery == "Remote" {
		whereClause += " AND work_model ILIKE '%Remote%'"
	}

	// SQL matches your slimmed-down struct exactly
	query := fmt.Sprintf(`
       SELECT 
          id, title, company, location, salary, type, work_model, sponsorship, 
          logo_gradient, culture, about, requirements, benefits,
          TO_CHAR(created_at, 'Mon DD') AS posted_at
       FROM jobs
       %s
       ORDER BY created_at DESC
    `, whereClause)

	rows, err := config.DB.Query(context.Background(), query, searchQuery, locationQuery)
	if err != nil {
		fmt.Printf("[JOB BOARD DB ERROR] Fetch failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load jobs"))
		return
	}
	defer rows.Close()

	var jobsList []Job
	for rows.Next() {
		var job Job
		var cultureBytes, reqBytes, benBytes []byte

		// Scan matches the exact 14 columns selected in the query
		err := rows.Scan(
			&job.ID, &job.Title, &job.Company, &job.Location, &job.Salary,
			&job.Type, &job.WorkModel, &job.Sponsorship, &job.LogoGradient,
			&cultureBytes, &job.About, &reqBytes, &benBytes, &job.PostedAt,
		)
		if err != nil {
			fmt.Printf("[JOB BOARD ROW ERROR]: %v\n", err)
			continue
		}

		// Unmarshal JSONB arrays securely
		json.Unmarshal(cultureBytes, &job.Culture)
		json.Unmarshal(reqBytes, &job.Requirements)
		json.Unmarshal(benBytes, &job.Benefits)

		// Mocking the Match Score & Analysis for now
		job.MatchScore = 85
		job.AIAnalysis = AIAnalysis{
			Strengths: []string{"Strong technical alignment", "Required years of experience"},
			Gaps:      []string{"Specific domain knowledge"},
			Summary:   "Solid overall fit. Highlight your adaptable tech stack in the interview.",
		}

		jobsList = append(jobsList, job)
	}

	if jobsList == nil {
		jobsList = []Job{}
	}
	c.JSON(http.StatusOK, jobsList)
}

// 2. Apply for a Job (Upgraded to capture form data)
func ApplyForJob(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	jobID := c.Param("id")

	// Capture the form data sent from React
	var formData map[string]interface{}
	if err := c.ShouldBindJSON(&formData); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("Invalid application data"))
		return
	}

	// Convert form data to JSONB for PostgreSQL
	metadataBytes, _ := json.Marshal(formData)

	_, err := config.DB.Exec(context.Background(),
		"INSERT INTO job_applications (job_id, user_id, metadata) VALUES ($1, $2, $3)",
		jobID, userIDStr, metadataBytes)

	if err != nil {
		fmt.Printf("[JOB BOARD DB ERROR] Application failed: %v\n", err)
		c.AbortWithError(http.StatusBadRequest, errors.New("You have already applied for this job."))
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Application submitted successfully!"})
}

// 3. AI Cover Letter Generator (The Magic Engine)
func DraftCoverLetter(c *gin.Context) {
	ctx := context.Background()
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	jobID := c.Param("id")

	// A. Capture the Tone from React Frontend
	var input struct {
		Tone string `json:"tone"`
	}

	// Default to 'Professional' if the payload is empty or fails
	tone := "Professional"
	if err := c.ShouldBindJSON(&input); err == nil && input.Tone != "" {
		tone = input.Tone
	}

	// B. Fetch User Profile
	var name, about, skills string
	err := config.DB.QueryRow(ctx, `
		SELECT u.full_name, COALESCE(p.about, 'Dedicated professional'), COALESCE(p.skills::text, '[]')
		FROM users u LEFT JOIN user_profiles p ON u.id = p.user_id WHERE u.id = $1
	`, userIDStr).Scan(&name, &about, &skills)

	if err != nil {
		fmt.Printf("[COVER LETTER DB ERROR] User fetch failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load user profile"))
		return
	}

	// C. Fetch Job Details
	var title, company, requirements string
	err = config.DB.QueryRow(ctx, "SELECT title, company, requirements::text FROM jobs WHERE id = $1", jobID).Scan(&title, &company, &requirements)
	if err != nil {
		fmt.Printf("[COVER LETTER DB ERROR] Job fetch failed: %v\n", err)
		c.AbortWithError(http.StatusNotFound, errors.New("Job not found"))
		return
	}

	// D. Spin up Gemini
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		fmt.Printf("[AI SDK ERROR] Client creation failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI Engine offline"))
		return
	}

	// E. The Humanized, Anti-Robotic Prompt
	prompt := fmt.Sprintf(`You are an elite career coach ghostwriting a cover letter for %s.
They are applying for the "%s" position at "%s".

User's Bio: %s
User's Skills: %s
Job Requirements: %s

CRITICAL INSTRUCTIONS FOR HUMANIZATION:
1. Tone: The letter MUST be strictly written in a %s tone.
2. Anti-Cliché Rule: Absolutely DO NOT use generic AI openers like "I am writing to express my interest in..." or "I am thrilled to apply for...". Start immediately with a strong, confident hook about their value.
3. Show, Don't Tell: Weave the user's specific skills naturally into the narrative against the job requirements. Do not just list skills.
4. Format: Write exactly 3 concise, impactful paragraphs. Make it sound like a real human wrote it quickly and confidently.
5. Output ONLY the final cover letter text. Do not include subject lines or placeholders like [Your Address] or [Company Address].`,
		name, title, company, about, skills, requirements, tone)

	contents := []*genai.Content{{Parts: []*genai.Part{{Text: prompt}}}}

	// F. Execute Inference
	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)

	if err != nil || len(result.Candidates) == 0 {
		fmt.Printf("[AI SDK ERROR] Inference failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate cover letter"))
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"coverLetter": result.Candidates[0].Content.Parts[0].Text,
	})
}
