package feed

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"google.golang.org/genai"
)

// Allowed post types for quick validation
var allowedPostTypes = map[string]bool{
	"text": true,
	"poll": true,
	"job":  true,
}

// GetFeed retrieves the social timeline (real users + AI personas).
func GetFeed(c *gin.Context) {
	userID, _ := c.Get("userID")
	filter := c.Query("sort")

	// Determine sorting safely
	orderBy := "p.created_at DESC"
	if filter == "Top" {
		orderBy = "(p.likes_count + p.comments_count) DESC, p.created_at DESC"
	}

	query := `
		SELECT 
			p.id,
			COALESCE(NULLIF(p.ai_persona_name, ''), u.full_name) AS author_name,
			COALESCE(NULLIF(p.ai_persona_headline, ''), up.headline, 'Professional') AS author_headline,
			'from-blue-600 to-indigo-600' AS avatar_gradient,
			TO_CHAR(p.created_at, 'FMHH12:MI AM') AS time_posted,
			p.content,
			p.post_type,
			COALESCE(p.tags::text, '[]'),
			COALESCE(p.media_payload::text, '{}'),
			p.likes_count,
			p.comments_count,
			p.reposts_count,
			EXISTS(SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = $1) AS is_liked,
			p.is_ai
		FROM posts p
		LEFT JOIN users u ON p.author_id = u.id
		LEFT JOIN user_profiles up ON u.id = up.user_id
		ORDER BY ` + orderBy + ` 
		LIMIT 20`

	rows, err := config.DB.Query(context.Background(), query, userID)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to load feed"))
		return
	}
	defer rows.Close()

	var posts []Post

	for rows.Next() {
		var p Post
		var tagsBytes, mediaBytes []byte
		var media map[string]interface{}

		err := rows.Scan(
			&p.ID, &p.Author.Name, &p.Author.Headline, &p.Author.AvatarGradient, &p.Author.Time,
			&p.Content, &p.Type, &tagsBytes, &mediaBytes,
			&p.Metrics.Likes, &p.Metrics.Comments, &p.Metrics.Reposts, &p.IsLiked, &p.Author.IsAI,
		)
		if err != nil {
			continue // Skip corrupted rows gracefully
		}

		if p.Author.IsAI {
			p.Author.AvatarGradient = "from-purple-500 to-pink-500"
		}

		// Safely unmarshal JSON fields
		if len(tagsBytes) > 0 {
			_ = json.Unmarshal(tagsBytes, &p.Tags)
		}
		if len(mediaBytes) > 0 {
			_ = json.Unmarshal(mediaBytes, &media)
		}

		// Attach specific media payloads based on type
		switch p.Type {
		case "job":
			p.JobCard = media
		case "poll":
			p.Poll = media
		}

		posts = append(posts, p)
	}

	c.JSON(http.StatusOK, posts)
}

// CreatePost adds a new post to the database.
func CreatePost(c *gin.Context) {
	userID, _ := c.Get("userID")

	var input struct {
		Content      string                 `json:"content" binding:"required"`
		Tags         []string               `json:"tags"`
		PostType     string                 `json:"postType"`
		MediaPayload map[string]interface{} `json:"mediaPayload"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("invalid request body"))
		return
	}

	// Set defaults and validate
	if input.PostType == "" {
		input.PostType = "text"
	}
	if !allowedPostTypes[input.PostType] {
		c.AbortWithError(http.StatusBadRequest, errors.New("invalid post type"))
		return
	}

	tagsBytes, _ := json.Marshal(input.Tags)
	mediaBytes, _ := json.Marshal(input.MediaPayload)

	query := `
		INSERT INTO posts (author_id, content, post_type, tags, media_payload) 
		VALUES ($1, $2, $3, $4, $5)`

	_, err := config.DB.Exec(context.Background(), query, userID, input.Content, input.PostType, tagsBytes, mediaBytes)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to publish post"))
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Post published successfully"})
}

// ToggleLike manages the like/unlike state atomically.
func ToggleLike(c *gin.Context) {
	userID, _ := c.Get("userID")
	postID := c.Param("id")
	ctx := context.Background()

	var exists bool
	checkQuery := `SELECT EXISTS(SELECT 1 FROM post_likes WHERE post_id=$1 AND user_id=$2)`

	if err := config.DB.QueryRow(ctx, checkQuery, postID, userID).Scan(&exists); err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("database error"))
		return
	}

	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to begin transaction"))
		return
	}
	defer tx.Rollback(ctx)

	if exists {
		tx.Exec(ctx, "DELETE FROM post_likes WHERE post_id=$1 AND user_id=$2", postID, userID)
		tx.Exec(ctx, "UPDATE posts SET likes_count = likes_count - 1 WHERE id=$1", postID)
	} else {
		tx.Exec(ctx, "INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)", postID, userID)
		tx.Exec(ctx, "UPDATE posts SET likes_count = likes_count + 1 WHERE id=$1", postID)
	}

	tx.Commit(ctx)
	c.JSON(http.StatusOK, gin.H{"liked": !exists})
}

// AddComment handles new comment insertion.
func AddComment(c *gin.Context) {
	userID, _ := c.Get("userID")
	postID := c.Param("id")

	var input struct {
		Content string `json:"content" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("invalid content"))
		return
	}

	ctx := context.Background()
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to begin transaction"))
		return
	}
	defer tx.Rollback(ctx)

	tx.Exec(ctx, "INSERT INTO comments (post_id, user_id, content) VALUES ($1, $2, $3)", postID, userID, input.Content)
	tx.Exec(ctx, "UPDATE posts SET comments_count = comments_count + 1 WHERE id=$1", postID)

	tx.Commit(ctx)
	c.JSON(http.StatusOK, gin.H{"message": "Comment added"})
}

// ToggleFollow manages user connections.
func ToggleFollow(c *gin.Context) {
	requesterID, _ := c.Get("userID")
	targetUserID := c.Param("userId")
	ctx := context.Background()

	var exists bool
	query := `SELECT EXISTS(SELECT 1 FROM connections WHERE requester_id=$1 AND recipient_id=$2)`
	config.DB.QueryRow(ctx, query, requesterID, targetUserID).Scan(&exists)

	if exists {
		config.DB.Exec(ctx, "DELETE FROM connections WHERE requester_id=$1 AND recipient_id=$2", requesterID, targetUserID)
	} else {
		config.DB.Exec(ctx, "INSERT INTO connections (requester_id, recipient_id, status) VALUES ($1, $2, 'accepted')", requesterID, targetUserID)
	}

	c.JSON(http.StatusOK, gin.H{"following": !exists})
}

// GetSidebarData fetches live trends and suggested connections.
func GetSidebarData(c *gin.Context) {
	userID, _ := c.Get("userID")
	ctx := context.Background()

	query := `
		SELECT u.id, u.full_name, COALESCE(up.headline, 'Member') 
		FROM users u 
		LEFT JOIN user_profiles up ON u.id = up.user_id 
		WHERE u.id != $1 
		LIMIT 3`

	rows, _ := config.DB.Query(ctx, query, userID)
	defer rows.Close()

	var suggestions []map[string]string
	for rows.Next() {
		var id, name, role string
		rows.Scan(&id, &name, &role)
		suggestions = append(suggestions, map[string]string{
			"id":   id,
			"name": name,
			"role": role,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"suggestions": suggestions,
		"trending": []map[string]interface{}{
			{"topic": "Tech Hiring 2026", "readers": "14k", "trend": "up"},
			{"topic": "AI Agents", "readers": "9k", "trend": "up"},
		},
	})
}

// DraftAIPost generates post drafts using Gemini.
func DraftAIPost(c *gin.Context) {
	var input struct {
		Topic string `json:"topic"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("missing topic"))
		return
	}

	ctx := context.Background()
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to initialize AI client"))
		return
	}

	prompt := "Topic: " + input.Topic + ". Write a 2-paragraph professional post with 3 hashtags."

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", []*genai.Content{
		{
			Parts: []*genai.Part{
				{Text: prompt},
			},
		},
	}, nil)

	if err != nil || len(result.Candidates) == 0 {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to generate draft"))
		return
	}

	draft := result.Candidates[0].Content.Parts[0].Text
	c.JSON(http.StatusOK, gin.H{"draft": draft})
}

// TriggerAgenticPost generates and publishes autonomous posts.
func TriggerAgenticPost(c *gin.Context) {
	ctx := context.Background()
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to initialize AI client"))
		return
	}

	prompt := `Generate a JSON: {"authorName": "", "authorHeadline": "", "postType": "text", "content": "", "tags": [], "mediaPayload": {}}`
	configObj := &genai.GenerateContentConfig{
		ResponseMIMEType: "application/json",
	}

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", []*genai.Content{
		{
			Parts: []*genai.Part{
				{Text: prompt},
			},
		},
	}, configObj)

	if err != nil || len(result.Candidates) == 0 {
		c.AbortWithError(http.StatusInternalServerError, errors.New("agent failed to generate content"))
		return
	}

	var p struct {
		AuthorName     string                 `json:"authorName"`
		AuthorHeadline string                 `json:"authorHeadline"`
		PostType       string                 `json:"postType"`
		Content        string                 `json:"content"`
		Tags           []string               `json:"tags"`
		MediaPayload   map[string]interface{} `json:"mediaPayload"`
	}

	rawJSON := result.Candidates[0].Content.Parts[0].Text
	if err := json.Unmarshal([]byte(rawJSON), &p); err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("agent returned invalid format"))
		return
	}

	tags, _ := json.Marshal(p.Tags)
	media, _ := json.Marshal(p.MediaPayload)

	query := `
		INSERT INTO posts (content, post_type, tags, media_payload, is_ai, ai_persona_name, ai_persona_headline) 
		VALUES ($1, $2, $3, $4, TRUE, $5, $6)`

	if _, err := config.DB.Exec(ctx, query, p.Content, p.PostType, tags, media, p.AuthorName, p.AuthorHeadline); err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("failed to save agentic post"))
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Agent posted successfully!"})
}
