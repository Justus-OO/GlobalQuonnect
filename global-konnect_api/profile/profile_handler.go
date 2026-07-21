package profile

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"global-konnect-api/storage"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/notifications"
	"io"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"google.golang.org/genai"
)

func GetMyProfile(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// DEBUG LOG
	fmt.Printf("[DEBUG] Attempting to fetch profile for User ID: %s\n", userIDStr)

	// Variables to hold raw DB returns
	// ADDED: resumeUrl string
	var fullName, role, email, headline, location, about, resumeUrl string
	var skills, experience, education, links []byte
	var views, atsMatches, credits int
	var isSubscriber bool

	// Recruiter specific fields
	var companyName, companyTagline, companyLocation, companyAbout, companySize, companyIndustry, companyWebsite, supportEmail, supportPhone string
	var companyOffices, socialLinks []byte

	// Billing fields
	var userPlan, companyPlan string
	var companyCreditsRemaining, companyCreditsTotal int

	// Master query
	// Note: We use $1::uuid to ensure type matching if the DB column is UUID
	query := `
       SELECT 
          u.full_name, 
          u.role,
          u.email,
          COALESCE(u.credits, 3),
          COALESCE(u.is_subscriber, false),
          COALESCE(u.subscription_plan, 'Free Tier'),

          -- Seeker Profile Fields (ADDED: COALESCE(p.resume_url, ''))
          COALESCE(p.headline, ''), COALESCE(p.location, ''), COALESCE(p.about, ''), 
          COALESCE(p.skills, '[]'::jsonb), COALESCE(p.experience, '[]'::jsonb), 
          COALESCE(p.education, '[]'::jsonb), COALESCE(p.links, '{"linkedin": "", "github": "", "portfolio": ""}'::jsonb), 
          COALESCE(p.views, 0), COALESCE(p.ats_matches, 98), COALESCE(p.resume_url, ''),

          -- Recruiter Profile Fields
          COALESCE(p.company_name, u.full_name), COALESCE(p.company_tagline, ''),
          COALESCE(p.company_location, ''), COALESCE(p.company_about, ''),
          COALESCE(p.company_size, ''), COALESCE(p.company_industry, ''),
          COALESCE(p.company_website, ''), COALESCE(p.support_email, u.email),
          COALESCE(p.support_phone, ''), COALESCE(p.company_offices, '[]'::jsonb),
          COALESCE(p.social_links, '{}'::jsonb),

          COALESCE(c.subscription_plan, 'Free Tier'),
          COALESCE(c.ai_tokens_max - c.ai_tokens_used, 0),
          COALESCE(c.ai_tokens_max, 0)

       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       LEFT JOIN companies c ON u.company_id = c.id
       WHERE u.id = $1::uuid
    `

	// ADDED: &resumeUrl added to the Scan parameters in the exact correct order
	err := config.DB.QueryRow(context.Background(), query, userIDStr).Scan(
		&fullName, &role, &email, &credits, &isSubscriber, &userPlan,
		&headline, &location, &about, &skills, &experience, &education, &links, &views, &atsMatches, &resumeUrl,
		&companyName, &companyTagline, &companyLocation, &companyAbout, &companySize, &companyIndustry,
		&companyWebsite, &supportEmail, &supportPhone, &companyOffices, &socialLinks,
		&companyPlan, &companyCreditsRemaining, &companyCreditsTotal,
	)

	if err != nil {
		// DETAILED ERROR LOGGING
		fmt.Printf("[CRITICAL ERROR] Failed to scan profile for user %s. Error: %v\n", userIDStr, err)
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"error":   "Profile not found",
			"details": err.Error(),
		})
		return
	}

	// Determine user type
	userType := "seeker"
	if strings.ToLower(role) == "recruiter" || strings.ToLower(role) == "employer" {
		userType = "recruiter"
	}

	// Choose the best plan source for the response
	planName := userPlan
	if userType == "recruiter" && companyPlan != "" {
		planName = companyPlan
	}

	// Build response
	response := gin.H{
		"userType":         userType,
		"email":            email,
		"credits":          credits,
		"creditsRemaining": credits,
		"creditsTotal":     credits,
		"plan":             planName,
		"is_subscriber":    isSubscriber,
	}

	if userType == "seeker" {
		response["name"] = fullName
		response["headline"] = headline
		response["location"] = location
		response["about"] = about
		response["views"] = views
		response["ats_matches"] = atsMatches
		response["resumeUrl"] = resumeUrl

		var skillsJSON, expJSON, eduJSON, linksJSON interface{}
		json.Unmarshal(skills, &skillsJSON)
		json.Unmarshal(experience, &expJSON)
		json.Unmarshal(education, &eduJSON)
		json.Unmarshal(links, &linksJSON)

		response["skills"] = skillsJSON
		response["experience"] = expJSON
		response["education"] = eduJSON
		response["links"] = linksJSON
	} else {
		response["companyName"] = companyName
		response["companyTagline"] = companyTagline
		response["companyLocation"] = companyLocation
		response["companyAbout"] = companyAbout
		response["companySize"] = companySize
		response["companyIndustry"] = companyIndustry
		response["companyWebsite"] = companyWebsite
		response["supportEmail"] = supportEmail
		response["supportPhone"] = supportPhone

		var officesJSON, socialJSON interface{}
		json.Unmarshal(companyOffices, &officesJSON)
		json.Unmarshal(socialLinks, &socialJSON)

		response["companyOffices"] = officesJSON
		response["socialLinks"] = socialJSON

		response["creditsRemaining"] = companyCreditsRemaining
		response["creditsTotal"] = companyCreditsTotal
	}

	c.JSON(http.StatusOK, response)
}

// 2. Save/Update the Profile
func UpdateMyProfile(c *gin.Context) {
	startTime := time.Now()
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// Log profile update attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeProfileUpdate,
			Status:       notifications.ActivityStatusPending,
			Description:  "Attempting to update profile information",
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("profile"),
			ResourceID:   uuidPtr(uuid.MustParse(userIDStr)),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	var input Profile
	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, err)
		return
	}

	ctx := context.Background()

	// Update the full_name in the users table first
	if input.Name != "" {
		if _, err := config.DB.Exec(ctx, "UPDATE users SET full_name = $1 WHERE id = $2", input.Name, userIDStr); err != nil {
			errMsg := "Failed to update profile name"
			c.AbortWithError(http.StatusInternalServerError, errors.New(errMsg))
			return
		}
	}

	query := `
       INSERT INTO user_profiles (
         user_id, headline, location, about, skills, experience, education, links,
         company_name, company_tagline, company_location, company_about, company_size,
         company_industry, company_website, company_hq, support_email, support_phone,
         company_offices, social_links
       )
       VALUES (
         $1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb,
         $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19::jsonb, $20::jsonb
       )
       ON CONFLICT (user_id) DO UPDATE SET
          headline = EXCLUDED.headline,
          location = EXCLUDED.location,
          about = EXCLUDED.about,
          skills = EXCLUDED.skills,
          experience = EXCLUDED.experience,
          education = EXCLUDED.education,
          links = EXCLUDED.links,
          company_name = EXCLUDED.company_name,
          company_tagline = EXCLUDED.company_tagline,
          company_location = EXCLUDED.company_location,
          company_about = EXCLUDED.company_about,
          company_size = EXCLUDED.company_size,
          company_industry = EXCLUDED.company_industry,
          company_website = EXCLUDED.company_website,
          company_hq = EXCLUDED.company_hq,
          support_email = EXCLUDED.support_email,
          support_phone = EXCLUDED.support_phone,
          company_offices = EXCLUDED.company_offices,
          social_links = EXCLUDED.social_links,
          updated_at = CURRENT_TIMESTAMP
    `

	_, err := config.DB.Exec(ctx, query,
		userIDStr, input.Headline, input.Location, input.About,
		input.Skills, input.Experience, input.Education, input.Links,
		input.CompanyName, input.CompanyTagline, input.CompanyLocation, input.CompanyAbout,
		input.CompanySize, input.CompanyIndustry, input.CompanyWebsite, input.CompanyHQ,
		input.SupportEmail, input.SupportPhone, input.CompanyOffices, input.SocialLinks,
	)

	if err != nil {
		fmt.Printf("Update Profile Error: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to save profile"))
		return
	}

	// Log successful profile update
	duration := time.Since(startTime).Milliseconds()
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeProfileUpdate,
			Status:       notifications.ActivityStatusSuccess,
			Description:  fmt.Sprintf("Profile updated: Name='%s', Headline='%s', Location='%s'", input.Name, input.Headline, input.Location),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("profile"),
			ResourceID:   uuidPtr(uuid.MustParse(userIDStr)),
			DurationMs:   &duration,
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Profile updated successfully",
	})
}

// 3. ParseCV (The AI Resume Engine + Storage Uploader)
func ParseCV(c *gin.Context) {
	// 1. Authenticate the User
	userIDContext, exists := c.Get("userID")
	if !exists || userIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userIDStr := fmt.Sprintf("%v", userIDContext)

	// 2. Extract the File
	fileHeader, err := c.FormFile("cv") // Using gin's built-in FormFile (matches ApplyForJob)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "No CV file provided"})
		return
	}

	if !strings.HasSuffix(strings.ToLower(fileHeader.Filename), ".pdf") {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Only PDF files are supported"})
		return
	}

	ctx := context.Background()

	// 3. Upload to Storage First
	// Assuming you have 'global-konnect-api/storage' imported
	resumeURL, err := storage.UploadFile(fileHeader, "resumes")
	if err != nil {
		fmt.Printf("[STORAGE ERROR] Failed to upload CV: %v\n", err)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload CV to storage"})
		return
	}

	// 4. Save to Database (Upsert Logic)
	query := `
       INSERT INTO user_profiles (user_id, resume_url, updated_at) 
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id) DO UPDATE SET 
          resume_url = EXCLUDED.resume_url,
          updated_at = CURRENT_TIMESTAMP
    `
	_, err = config.DB.Exec(ctx, query, userIDStr, resumeURL)
	if err != nil {
		fmt.Printf("[DB ERROR] Failed to attach CV to profile: %v\n", err)
		// We log the error but don't abort, so the user still gets their AI parsing results
	}

	// 5. Read the file bytes for Gemini Parsing
	file, err := fileHeader.Open()
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to open uploaded file"})
		return
	}
	defer file.Close()

	fileBytes, err := io.ReadAll(file)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to read file bytes"})
		return
	}

	// 6. Run AI Parsing
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "AI Engine offline"})
		return
	}

	prompt := `You are an expert technical recruiter system. Extract the candidate's data from the attached resume PDF.
Return ONLY raw JSON matching this exact schema. Do not include markdown blocks.

{
  "about": "A powerful 2-3 sentence professional summary based on their experience.",
  "skills": ["React.js", "Go", "Docker"],
  "experience": [
    {"id": 1, "role": "Title", "company": "Company", "dates": "Jan 2020 - Present", "desc": "Concise summary of achievements"}
  ],
  "education": [
    {"id": 1, "degree": "BSc Computer Science", "school": "University", "dates": "2016 - 2020"}
  ]
}`

	configObj := &genai.GenerateContentConfig{
		ResponseMIMEType: "application/json",
	}

	contents := []*genai.Content{{
		Parts: []*genai.Part{
			{Text: prompt},
			{InlineData: &genai.Blob{MIMEType: "application/pdf", Data: fileBytes}},
		},
	}}

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, configObj)

	if err != nil || len(result.Candidates) == 0 {
		fmt.Printf("[AI PARSE ERROR]: %v\n", err)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to parse resume"})
		return
	}

	// 7. Inject the saved URL into the return payload
	var parsedData map[string]interface{}
	json.Unmarshal([]byte(result.Candidates[0].Content.Parts[0].Text), &parsedData)

	// Send the real URL back to the frontend so the UI can update immediately
	parsedData["resumeUrl"] = resumeURL

	c.JSON(http.StatusOK, parsedData)
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
