package profile

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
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

// 1. Load the User's Profile
func GetMyProfile(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	var p Profile
	query := `
       SELECT u.full_name, 
              COALESCE(p.headline, ''), COALESCE(p.location, ''), COALESCE(p.about, ''), 
              COALESCE(p.skills, '[]'::jsonb), COALESCE(p.experience, '[]'::jsonb), 
              COALESCE(p.education, '[]'::jsonb), COALESCE(p.links, '{"linkedin": "", "github": "", "portfolio": ""}'::jsonb), 
              COALESCE(p.views, 0), COALESCE(p.ats_matches, 98)
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1
    `

	err := config.DB.QueryRow(context.Background(), query, userIDStr).Scan(
		&p.Name, &p.Headline, &p.Location, &p.About,
		&p.Skills, &p.Experience, &p.Education, &p.Links, &p.Views, &p.ATSMatches,
	)

	if err != nil {
		fmt.Printf("Get Profile Error: %v\n", err)
		c.AbortWithError(http.StatusNotFound, errors.New("Profile not found"))
		return
	}

	c.JSON(http.StatusOK, p)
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
			go func() {
				logInput := notifications.LogActivityInput{
					UserID:       uuid.MustParse(userIDStr),
					Type:         notifications.ActivityTypeProfileUpdate,
					Status:       notifications.ActivityStatusFailure,
					Description:  errMsg,
					IPAddress:    c.ClientIP(),
					UserAgent:    c.Request.UserAgent(),
					ErrorMessage: &errMsg,
				}
				_ = notifications.LogActivity(context.Background(), logInput)
			}()
			c.AbortWithError(http.StatusInternalServerError, errors.New(errMsg))
			return
		}
	}

	// UPSERT: If the profile doesn't exist, INSERT it. If it does, UPDATE it.
	query := `
       INSERT INTO user_profiles (user_id, headline, location, about, skills, experience, education, links)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb)
       ON CONFLICT (user_id) DO UPDATE SET
          headline = EXCLUDED.headline,
          location = EXCLUDED.location,
          about = EXCLUDED.about,
          skills = EXCLUDED.skills,
          experience = EXCLUDED.experience,
          education = EXCLUDED.education,
          links = EXCLUDED.links,
          updated_at = CURRENT_TIMESTAMP
    `

	_, err := config.DB.Exec(ctx, query,
		userIDStr, input.Headline, input.Location, input.About,
		input.Skills, input.Experience, input.Education, input.Links,
	)

	if err != nil {
		fmt.Printf("Update Profile Error: %v\n", err)
		errMsg := fmt.Sprintf("Failed to save profile: %v", err)
		go func() {
			logInput := notifications.LogActivityInput{
				UserID:       uuid.MustParse(userIDStr),
				Type:         notifications.ActivityTypeProfileUpdate,
				Status:       notifications.ActivityStatusFailure,
				Description:  "Profile update failed",
				IPAddress:    c.ClientIP(),
				UserAgent:    c.Request.UserAgent(),
				ErrorMessage: &errMsg,
			}
			_ = notifications.LogActivity(context.Background(), logInput)
		}()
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

// 3. ParseCV (The AI Resume Engine)
func ParseCV(c *gin.Context) {
	file, header, err := c.Request.FormFile("cv")
	if err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("No CV file provided"))
		return
	}
	defer file.Close()

	if !strings.HasSuffix(header.Filename, ".pdf") {
		c.AbortWithError(http.StatusBadRequest, errors.New("Only PDF files are supported"))
		return
	}

	fileBytes, err := io.ReadAll(file)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to read file"))
		return
	}

	ctx := context.Background()
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("AI Engine offline"))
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
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to parse resume"))
		return
	}

	var parsedData map[string]interface{}
	json.Unmarshal([]byte(result.Candidates[0].Content.Parts[0].Text), &parsedData)

	c.JSON(http.StatusOK, parsedData)
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
