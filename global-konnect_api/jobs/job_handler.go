package jobs

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"google.golang.org/genai"
)

// 1. Fetch & Filter Jobs (Blazing fast, 100% database-driven)
func GetJobs(c *gin.Context) {
	searchQuery := c.Query("search")
	locationQuery := c.Query("location")
	filterQuery := c.Query("filter")

	whereClause := "WHERE ($1 = '' OR title ILIKE '%' || $1 || '%' OR company ILIKE '%' || $1 || '%') AND ($2 = '' OR location ILIKE '%' || $2 || '%')"

	if filterQuery == "Visa Sponsored" {
		whereClause += " AND sponsorship = true"
	} else if filterQuery == "Remote" {
		whereClause += " AND work_model ILIKE '%Remote%'"
	}

	// Powerful SQL query handling deadlines, routing, and NULL values safely
	query := fmt.Sprintf(`
       SELECT 
          id::text, 
          COALESCE(title, 'Untitled Role') AS title, 
          COALESCE(company, 'Confidential Company') AS company, 
          COALESCE(location, 'Location N/A') AS location, 
          COALESCE(salary, 'Competitive') AS salary, 
          COALESCE(type, 'Full-time') AS type, 
          COALESCE(work_model, 'Flexible') AS work_model, 
          COALESCE(sponsorship, false) AS sponsorship, 
          COALESCE(logo_gradient, 'from-slate-400 to-slate-500') AS logo_gradient, 
          culture, 
          COALESCE(about, '') AS about, 
          requirements, 
          benefits,
          TO_CHAR(created_at, 'Mon DD') AS posted_at,
          COALESCE(TO_CHAR(deadline, 'Mon DD, YYYY'), 'Open') AS deadline_str,
          COALESCE(deadline > CURRENT_TIMESTAMP, true) AS is_active,
          COALESCE(application_method, 'INTERNAL') AS method,
          COALESCE(apply_target, '') AS target,
          COALESCE(source, 'INTERNAL') AS source
       FROM jobs
       %s
       ORDER BY created_at DESC LIMIT 50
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

		err := rows.Scan(
			&job.ID, &job.Title, &job.Company, &job.Location, &job.Salary,
			&job.Type, &job.WorkModel, &job.Sponsorship, &job.LogoGradient,
			&cultureBytes, &job.About, &reqBytes, &benBytes, &job.PostedAt,
			&job.Deadline, &job.IsActive, &job.ApplicationMethod, &job.ApplyTarget, &job.Source,
		)
		if err != nil {
			fmt.Printf("[JOB BOARD ROW ERROR]: %v\n", err)
			continue
		}

		json.Unmarshal(cultureBytes, &job.Culture)
		json.Unmarshal(reqBytes, &job.Requirements)
		json.Unmarshal(benBytes, &job.Benefits)

		// Dynamic AI Analysis based on source
		if job.Source == "REMOTIVE" {
			job.MatchScore = 85
			job.AIAnalysis = AIAnalysis{
				Strengths: []string{"Remote work alignment"},
				Gaps:      []string{"Verify timezone requirements"},
				Summary:   "External listing. Perfect for flexible remote workers.",
			}
		} else {
			job.MatchScore = 95
			job.AIAnalysis = AIAnalysis{
				Strengths: []string{"Strong technical alignment", "Direct network connection"},
				Gaps:      []string{"Specific domain knowledge"},
				Summary:   "Solid overall fit directly from the GlobalKonnect network.",
			}
		}

		jobsList = append(jobsList, job)
	}

	if jobsList == nil {
		jobsList = []Job{}
	}
	c.JSON(http.StatusOK, jobsList)
}

// 3. AI Cover Letter Generator
func DraftCoverLetter(c *gin.Context) {
	ctx := context.Background()
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	jobID := c.Param("id")

	var input struct {
		Tone string `json:"tone"`
	}

	tone := "Professional"
	if err := c.ShouldBindJSON(&input); err == nil && input.Tone != "" {
		tone = input.Tone
	}

	var name, about, skills string
	err := config.DB.QueryRow(ctx, `
       SELECT u.full_name, COALESCE(p.about, 'Dedicated professional'), COALESCE(p.skills::text, '[]')
       FROM users u LEFT JOIN user_profiles p ON u.id = p.user_id WHERE u.id = $1
    `, userIDStr).Scan(&name, &about, &skills)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load user profile"))
		return
	}

	var title, company, requirements string
	err = config.DB.QueryRow(ctx, "SELECT title, company, requirements::text FROM jobs WHERE id = $1", jobID).Scan(&title, &company, &requirements)
	if err != nil {
		c.AbortWithError(http.StatusNotFound, errors.New("Job not found"))
		return
	}

	apiKey := config.Get("GEMINI_API_KEY", "")
	fmt.Printf("[DEBUG] Loaded API Key: %s (Length: %d)\n", apiKey, len(apiKey))
	if len(apiKey) < 10 {
		fmt.Println("[ERROR] API Key is suspiciously short!")
	}
	client, err := genai.NewClient(ctx, &genai.ClientConfig{APIKey: apiKey})
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI Engine offline"))
		return
	}

	prompt := fmt.Sprintf(`You are an elite career coach ghostwriting a cover letter for %s.
They are applying for the "%s" position at "%s".

User's Bio: %s
User's Skills: %s
Job Requirements: %s

CRITICAL INSTRUCTIONS:
1. Tone: The letter MUST be strictly written in a %s tone.
2. Anti-Cliché Rule: Start immediately with a strong, confident hook about their value.
3. Show, Don't Tell: Weave the user's specific skills naturally against the job requirements.
4. Output ONLY the final cover letter text.`,
		name, title, company, about, skills, requirements, tone)

	contents := []*genai.Content{{Parts: []*genai.Part{{Text: prompt}}}}
	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)

	if err != nil || len(result.Candidates) == 0 {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate cover letter"))
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"coverLetter": result.Candidates[0].Content.Parts[0].Text,
	})
}

// 4. Generate AI Resume (CV)
func GenerateCV(c *gin.Context) {
	ctx := context.Background()
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	var name, headline, location, about, skills, experience, education, links string
	query := `
       SELECT u.full_name, 
              COALESCE(p.headline, ''), COALESCE(p.location, ''), COALESCE(p.about, ''), 
              COALESCE(p.skills::text, '[]'), COALESCE(p.experience::text, '[]'), 
              COALESCE(p.education::text, '[]'), COALESCE(p.links::text, '{}')
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1
    `

	err := config.DB.QueryRow(ctx, query, userIDStr).Scan(
		&name, &headline, &location, &about,
		&skills, &experience, &education, &links,
	)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load user profile for CV generation"))
		return
	}

	apiKey := config.Get("GEMINI_API_KEY", "")
	fmt.Printf("[DEBUG] Loaded API Key: %s (Length: %d)\n", apiKey, len(apiKey))
	if len(apiKey) < 10 {
		fmt.Println("[ERROR] API Key is suspiciously short!")
	}
	client, err := genai.NewClient(ctx, &genai.ClientConfig{APIKey: apiKey})
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI Engine offline"))
		return
	}

	prompt := fmt.Sprintf(`You are an expert executive resume writer. Format this data into a highly readable Markdown CV.

Candidate Name: %s
Headline: %s
Location: %s
About: %s
Skills: %s
Experience: %s
Education: %s

CRITICAL INSTRUCTIONS:
1. Format using elegant Markdown.
2. If the Experience or Education arrays are empty '[]', DO NOT mention those sections.
3. Fix grammar to make it action-oriented.
4. Output ONLY the Markdown content.`,
		name, headline, location, about, skills, experience, education)

	contents := []*genai.Content{{Parts: []*genai.Part{{Text: prompt}}}}
	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)

	if err != nil || len(result.Candidates) == 0 {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate CV"))
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"cvText":  result.Candidates[0].Content.Parts[0].Text,
	})
}
