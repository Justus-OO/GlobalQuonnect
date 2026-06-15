package profile

import (
	"context"
	"errors"
	"global-konnect-api/config"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Fetch a public profile and increment the view count
func GetPublicProfile(c *gin.Context) {
	targetUserID := c.Param("id")

	var p Profile

	// We use an UPDATE ... RETURNING query.
	// This increments the view count and fetches the data in ONE single database trip.
	query := `
		UPDATE user_profiles p
		SET views = views + 1
		FROM users u
		WHERE p.user_id = u.id AND p.user_id = $1
		RETURNING u.full_name, COALESCE(p.headline, ''), COALESCE(p.location, ''), 
		          COALESCE(p.about, ''), COALESCE(p.skills, '[]'::jsonb), 
		          COALESCE(p.experience, '[]'::jsonb), COALESCE(p.education, '[]'::jsonb), 
		          COALESCE(p.links, '{"linkedin": "", "github": "", "portfolio": ""}'::jsonb), 
		          p.views, p.ats_matches
	`

	err := config.DB.QueryRow(context.Background(), query, targetUserID).Scan(
		&p.Name, &p.Headline, &p.Location, &p.About,
		&p.Skills, &p.Experience, &p.Education, &p.Links, &p.Views, &p.ATSMatches,
	)

	if err != nil {
		c.AbortWithError(http.StatusNotFound, errors.New("User profile not found"))
		return
	}

	c.JSON(http.StatusOK, p)
}
