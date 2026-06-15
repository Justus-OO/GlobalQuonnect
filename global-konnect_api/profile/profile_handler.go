package profile

import (
	"context"
	"errors"
	"fmt"
	"global-konnect-api/config"
	"net/http"

	"github.com/gin-gonic/gin"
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
	// Upgraded with COALESCE to prevent any NULL scanning panics
	// and LEFT JOIN to ensure we get a result even if the profile row is missing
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
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// Bind the incoming JSON from React/Postman
	var input Profile
	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, err)
		return
	}

	// UPSERT: If the profile doesn't exist, INSERT it. If it does, UPDATE it.
	query := `
		INSERT INTO user_profiles (user_id, headline, location, about, skills, experience, education, links)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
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

	_, err := config.DB.Exec(context.Background(), query,
		userIDStr, input.Headline, input.Location, input.About,
		input.Skills, input.Experience, input.Education, input.Links,
	)

	if err != nil {
		fmt.Printf("Update Profile Error: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to save profile"))
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Profile updated successfully",
	})
}
