package jobs

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jung-kurt/gofpdf"
	"google.golang.org/genai"
)

func GetJobs(c *gin.Context) {
	searchQuery := c.Query("search")
	locationQuery := c.Query("location")
	filterQuery := c.Query("filter")

	// 1. Dynamic Parameterized Query Builder (Prevents timeouts & SQL Injection)
	whereClause := "WHERE 1=1"
	var queryArgs []interface{}
	argCount := 1

	// [NEW] Extract User ID to filter out already applied jobs
	userIDContext, exists := c.Get("userID")
	if exists && userIDContext != nil {
		userIDStr := fmt.Sprintf("%v", userIDContext)

		// Log job search activity
		go func() {
			logInput := notifications.LogActivityInput{
				UserID:      uuid.MustParse(userIDStr),
				Type:        notifications.ActivityTypeJobSearch,
				Status:      notifications.ActivityStatusSuccess,
				Description: fmt.Sprintf("Searching for jobs - Search: %s, Location: %s, Filter: %s", searchQuery, locationQuery, filterQuery),
				IPAddress:   c.ClientIP(),
				UserAgent:   c.Request.UserAgent(),
			}
			_ = notifications.LogActivity(context.Background(), logInput)
		}()

		// Hide jobs where a record exists in job_applications for this user
		whereClause += fmt.Sprintf(" AND NOT EXISTS (SELECT 1 FROM job_applications ja WHERE ja.job_id = jobs.id AND ja.user_id = $%d)", argCount)
		queryArgs = append(queryArgs, userIDStr)
		argCount++
	}

	if searchQuery != "" {
		whereClause += fmt.Sprintf(" AND (title ILIKE $%d OR company ILIKE $%d)", argCount, argCount)
		queryArgs = append(queryArgs, "%"+searchQuery+"%")
		argCount++
	}

	if locationQuery != "" {
		whereClause += fmt.Sprintf(" AND location ILIKE $%d", argCount)
		queryArgs = append(queryArgs, "%"+locationQuery+"%")
		argCount++
	}

	if filterQuery == "Visa Sponsored" {
		whereClause += " AND sponsorship = true"
	} else if filterQuery == "Remote" {
		whereClause += fmt.Sprintf(" AND work_model ILIKE $%d", argCount)
		queryArgs = append(queryArgs, "%Remote%")
		argCount++
	}

	// 2. Execute powerful SQL combining COALESCE safety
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
          COALESCE(culture, '[]'::jsonb) AS culture, 
          COALESCE(about, '') AS about, 
          COALESCE(requirements, '[]'::jsonb) AS requirements, 
          COALESCE(benefits, '[]'::jsonb) AS benefits,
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

	rows, err := config.DB.Query(context.Background(), query, queryArgs...)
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

func GetPublicJobs(c *gin.Context) {
	searchQuery := c.Query("search")
	locationQuery := c.Query("location")
	filterQuery := c.Query("filter") // Legacy quick filter

	// New Advanced Filters from Home.tsx (expected as comma-separated strings)
	workModelQuery := c.Query("workModel")
	roleLevelQuery := c.Query("roleLevel")
	companyStageQuery := c.Query("companyStage")
	typeQuery := c.Query("type")

	// 1. Dynamic Parameterized Query Builder
	whereClause := "WHERE 1=1"
	var queryArgs []interface{}
	argCount := 1

	// Note: User ID check has been REMOVED for public access.

	if searchQuery != "" {
		whereClause += fmt.Sprintf(" AND (title ILIKE $%d OR company ILIKE $%d)", argCount, argCount)
		queryArgs = append(queryArgs, "%"+searchQuery+"%")
		argCount++
	}

	if locationQuery != "" {
		whereClause += fmt.Sprintf(" AND location ILIKE $%d", argCount)
		queryArgs = append(queryArgs, "%"+locationQuery+"%")
		argCount++
	}

	// Legacy Quick Toggles
	if filterQuery == "Visa Sponsored" {
		whereClause += " AND sponsorship = true"
	} else if filterQuery == "Remote" {
		whereClause += fmt.Sprintf(" AND work_model ILIKE $%d", argCount)
		queryArgs = append(queryArgs, "%Remote%")
		argCount++
	}

	// --- Helper function for dynamic IN clauses ---
	// Generates: AND column_name IN ($X, $Y, $Z)
	buildInClause := func(column string, queryStr string) {
		if queryStr == "" {
			return
		}
		values := strings.Split(queryStr, ",")
		var placeholders []string
		for _, val := range values {
			placeholders = append(placeholders, fmt.Sprintf("$%d", argCount))
			queryArgs = append(queryArgs, strings.TrimSpace(val))
			argCount++
		}
		whereClause += fmt.Sprintf(" AND %s IN (%s)", column, strings.Join(placeholders, ","))
	}

	// Apply Advanced Array Filters
	buildInClause("work_model", workModelQuery)
	buildInClause("role_level", roleLevelQuery)
	buildInClause("company_stage", companyStageQuery)
	buildInClause("type", typeQuery)

	// 2. Execute powerful SQL combining COALESCE safety
	// NOTE: Ensure 'role_level' and 'company_stage' exist in your jobs table!
	query := fmt.Sprintf(`
		SELECT 
			id::text, 
			COALESCE(title, 'Untitled Role') AS title, 
			COALESCE(NULLIF(TRIM(company), ''), 'Confidential Company') AS company,
			COALESCE(location, 'Location N/A') AS location, 
			COALESCE(salary, 'Competitive') AS salary, 
			COALESCE(type, 'Full-time') AS type, 
			COALESCE(work_model, 'Flexible') AS work_model, 
			COALESCE(role_level, 'Mid-Level') AS role_level,
			COALESCE(company_stage, 'Enterprise') AS company_stage,
			COALESCE(sponsorship, false) AS sponsorship, 
			COALESCE(logo_gradient, 'from-slate-400 to-slate-500') AS logo_gradient, 
			COALESCE(culture, '[]'::jsonb) AS culture, 
			COALESCE(about, '') AS about, 
			COALESCE(requirements, '[]'::jsonb) AS requirements, 
			COALESCE(benefits, '[]'::jsonb) AS benefits,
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

	rows, err := config.DB.Query(context.Background(), query, queryArgs...)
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
			&job.Type, &job.WorkModel, &job.RoleLevel, &job.CompanyStage,
			&job.Sponsorship, &job.LogoGradient,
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
func DraftCoverLetter(c *gin.Context) {
	ctx := context.Background()
	userIDContext, exists := c.Get("userID")
	if !exists || userIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userIDStr := fmt.Sprintf("%v", userIDContext)
	jobID := c.Param("id")

	var input struct {
		Tone string `json:"tone"`
	}

	tone := "Professional"
	if err := c.ShouldBindJSON(&input); err == nil && input.Tone != "" {
		tone = input.Tone
	}

	// 1. SUBSCRIPTION & CREDIT GATE
	var userCredits int
	var isSubscriber bool
	var subExpires *time.Time

	err := config.DB.QueryRow(ctx, `
       SELECT COALESCE(credits, 0), COALESCE(is_subscriber, false), subscription_expires_at 
       FROM users WHERE id = $1`, userIDStr).Scan(&userCredits, &isSubscriber, &subExpires)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify account limits"})
		return
	}

	activeSubscriber := isSubscriber && (subExpires == nil || subExpires.After(time.Now()))
	creditsRemaining := -1 // -1 signifies unlimited (subscriber)

	if !activeSubscriber {
		if userCredits <= 0 {
			c.JSON(http.StatusPaymentRequired, gin.H{
				"error":            "Insufficient credits for AI generation.",
				"requiresPayment":  true,
				"creditsRemaining": 0,
			})
			return
		}

		// Atomically deduct 1 credit
		err = config.DB.QueryRow(ctx, "UPDATE users SET credits = credits - 1 WHERE id = $1 AND credits > 0 RETURNING credits", userIDStr).Scan(&creditsRemaining)
		if err != nil {
			c.JSON(http.StatusPaymentRequired, gin.H{"error": "Failed to process AI credit."})
			return
		}
	}

	// 2. FETCH USER AND JOB DATA
	var name, about, skills string
	err = config.DB.QueryRow(ctx, `
       SELECT u.full_name, COALESCE(p.about, 'Dedicated professional'), COALESCE(p.skills::text, '[]')
       FROM users u LEFT JOIN user_profiles p ON u.id = p.user_id WHERE u.id = $1
    `, userIDStr).Scan(&name, &about, &skills)

	if err != nil {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load user profile"))
		return
	}

	var title, company, requirements string
	err = config.DB.QueryRow(ctx, `
       SELECT COALESCE(title, 'Target Role'), COALESCE(company, 'Hiring Company'), COALESCE(requirements::text, '[]') 
       FROM jobs WHERE id = $1
    `, jobID).Scan(&title, &company, &requirements)

	if err != nil {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithError(http.StatusNotFound, errors.New("Job not found"))
		return
	}

	// 3. AI GENERATION
	apiKey := config.Get("GEMINI_API_KEY", "")
	if len(apiKey) < 10 {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "AI Engine configuration error"})
		return
	}

	client, err := genai.NewClient(ctx, &genai.ClientConfig{APIKey: apiKey})
	if err != nil {
		refundCredit(ctx, userIDStr, activeSubscriber)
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
4. Output ONLY the final cover letter text. Do not include introductory conversational text.`,
		name, title, company, about, skills, requirements, tone)

	var result *genai.GenerateContentResponse
	var apiErr error
	maxRetries := 3

	for attempt := 1; attempt <= maxRetries; attempt++ {
		contents := []*genai.Content{{Parts: []*genai.Part{{Text: prompt}}}}
		result, apiErr = client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)

		if apiErr == nil {
			break
		}
		if attempt < maxRetries {
			time.Sleep(time.Duration(attempt*2) * time.Second)
		}
	}

	if apiErr != nil {
		refundCredit(ctx, userIDStr, activeSubscriber)
		if strings.Contains(apiErr.Error(), "503") || strings.Contains(apiErr.Error(), "high demand") {
			c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Google's AI servers are currently overloaded. Please try again in a few moments."})
			return
		}
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate cover letter"))
		return
	}

	if result == nil || len(result.Candidates) == 0 || result.Candidates[0].Content == nil || len(result.Candidates[0].Content.Parts) == 0 {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI Engine returned an empty response"))
		return
	}

	// 4. LOG ACTIVITY
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        "AI_COVER_LETTER",
			Status:      notifications.ActivityStatusSuccess,
			Description: fmt.Sprintf("Generated %s cover letter for %s", tone, company),
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	c.JSON(http.StatusOK, gin.H{
		"success":          true,
		"coverLetter":      result.Candidates[0].Content.Parts[0].Text,
		"creditsRemaining": creditsRemaining,
	})
}

func refundCredit(ctx context.Context, userID string, isSubscriber bool) {
	if !isSubscriber {
		_, _ = config.DB.Exec(ctx, "UPDATE users SET credits = credits + 1 WHERE id = $1", userID)
	}
}
func GenerateCV(c *gin.Context) {
	ctx := context.Background()
	userIDContext, exists := c.Get("userID")
	if !exists || userIDContext == nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userIDContext)

	// 1. SUBSCRIPTION & CREDIT GATE
	var userCredits int
	var isSubscriber bool
	var subExpires *time.Time

	err := config.DB.QueryRow(ctx, `
       SELECT COALESCE(credits, 0), COALESCE(is_subscriber, false), subscription_expires_at 
       FROM users WHERE id = $1`, userIDStr).Scan(&userCredits, &isSubscriber, &subExpires)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify account limits"})
		return
	}

	activeSubscriber := isSubscriber && (subExpires == nil || subExpires.After(time.Now()))
	creditsRemaining := -1

	if !activeSubscriber {
		if userCredits <= 0 {
			c.JSON(http.StatusPaymentRequired, gin.H{
				"error":            "Insufficient credits for AI generation.",
				"requiresPayment":  true,
				"creditsRemaining": 0,
			})
			return
		}

		err = config.DB.QueryRow(ctx, "UPDATE users SET credits = credits - 1 WHERE id = $1 AND credits > 0 RETURNING credits", userIDStr).Scan(&creditsRemaining)
		if err != nil {
			c.JSON(http.StatusPaymentRequired, gin.H{"error": "Failed to process AI credit."})
			return
		}
	}

	// 2. FETCH USER PROFILE DATA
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

	err = config.DB.QueryRow(ctx, query, userIDStr).Scan(
		&name, &headline, &location, &about,
		&skills, &experience, &education, &links,
	)

	if err != nil {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load user profile for CV generation"))
		return
	}

	// 3. AI GENERATION
	apiKey := config.Get("GEMINI_API_KEY", "")
	if len(apiKey) < 10 {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "AI Engine configuration error"})
		return
	}

	client, err := genai.NewClient(ctx, &genai.ClientConfig{APIKey: apiKey})
	if err != nil {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI Engine offline"))
		return
	}

	prompt := fmt.Sprintf(`You are an expert executive resume writer. Format this data into a clean, professional text resume.

Candidate Name: %s
Headline: %s
Location: %s
About: %s
Skills: %s
Experience: %s
Education: %s

CRITICAL INSTRUCTIONS:
1. Format as clean, readable text. Use standard spacing.
2. If the Experience or Education arrays are empty '[]', DO NOT mention those sections.
3. Fix grammar to make it action-oriented and professional.
4. Output ONLY the raw resume text. NO markdown code blocks, NO HTML.`,
		name, headline, location, about, skills, experience, education)

	var result *genai.GenerateContentResponse
	var apiErr error
	maxRetries := 3

	for attempt := 1; attempt <= maxRetries; attempt++ {
		contents := []*genai.Content{{Parts: []*genai.Part{{Text: prompt}}}}
		result, apiErr = client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)

		if apiErr == nil {
			break
		}
		if attempt < maxRetries {
			time.Sleep(time.Duration(attempt*2) * time.Second)
		}
	}

	if apiErr != nil || result == nil || len(result.Candidates) == 0 {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate CV"))
		return
	}

	cvText := result.Candidates[0].Content.Parts[0].Text

	// Clean any accidental markdown artifacts
	cvText = strings.TrimPrefix(cvText, "```markdown\n")
	cvText = strings.TrimPrefix(cvText, "```text\n")
	cvText = strings.TrimPrefix(cvText, "```\n")
	cvText = strings.TrimSuffix(cvText, "\n```")

	// 4. CONVERT TO PDF ON THE FLY
	pdf := gofpdf.New("P", "mm", "A4", "")
	pdf.AddPage()
	pdf.SetFont("Arial", "", 11)

	// Convert unicode to Windows-1252 to prevent rendering issues in standard Arial
	tr := pdf.UnicodeTranslatorFromDescriptor("")
	pdf.MultiCell(0, 6, tr(cvText), "", "", false)

	var buf bytes.Buffer
	err = pdf.Output(&buf)
	if err != nil {
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to compile PDF document"))
		return
	}

	// Encode PDF to Base64 to send via JSON safely
	pdfBase64 := base64.StdEncoding.EncodeToString(buf.Bytes())

	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        "AI_CV_GENERATION",
			Status:      notifications.ActivityStatusSuccess,
			Description: "Auto-generated PDF Resume",
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	c.JSON(http.StatusOK, gin.H{
		"success":          true,
		"cvText":           cvText,
		"pdfBase64":        pdfBase64,
		"creditsRemaining": creditsRemaining,
	})
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
