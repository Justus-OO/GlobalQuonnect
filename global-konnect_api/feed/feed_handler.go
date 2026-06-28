package feed

import (
	"context"
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/notifications"
	"global-konnect-api/storage" // Your newly added storage package

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"google.golang.org/genai"
)

var allowedPostTypes = map[string]bool{
	"text": true,
	"poll": true,
	"job":  true,
}

// ============================================================================
// 1. FETCH FEED (WITH COMMENTS & REPOSTS)
// ============================================================================
func GetFeed(c *gin.Context) {
	userIDContext, exists := c.Get("userID")
	if !exists || userIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userID := fmt.Sprintf("%v", userIDContext)
	filter := c.Query("sort")
	selectedTag := c.Query("tag")

	orderBy := "p.created_at DESC"
	if filter == "Top" {
		orderBy = "(p.likes_count + p.comments_count) DESC, p.created_at DESC"
	}

	whereClause := "WHERE 1=1"
	var queryArgs []interface{}
	queryArgs = append(queryArgs, userID) // $1 is always userID

	if selectedTag != "" {
		whereClause += " AND p.tags @> $2::jsonb"
		tagJSON, _ := json.Marshal([]string{selectedTag})
		queryArgs = append(queryArgs, string(tagJSON)) // $2 maps containment criteria string
	}

	// Advanced SQL: Using json_agg to pull comments directly into the feed query
	query := fmt.Sprintf(`
       SELECT 
          p.id,
          COALESCE(NULLIF(p.ai_persona_name, ''), u.full_name) AS author_name,
          COALESCE(NULLIF(p.ai_persona_headline, ''), up.headline, 'Professional') AS author_headline,
          'theme-primary-gradient' AS avatar_gradient,
          TO_CHAR(p.created_at, 'FMHH12:MI AM') AS time_posted,
          p.content,
          p.post_type,
          COALESCE(p.tags::text, '[]'),
          COALESCE(p.media_payload::text, '{}'),
          p.likes_count,
          p.comments_count,
          p.reposts_count,
          EXISTS(SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = $1) AS is_liked,
          p.is_ai,
          EXISTS(SELECT 1 FROM poll_votes pv WHERE pv.post_id = p.id AND pv.user_id = $1) AS user_voted,
          (SELECT pv.option_index FROM poll_votes pv WHERE pv.post_id = p.id AND pv.user_id = $1 LIMIT 1) AS selected_option,
          (SELECT COUNT(*) FROM poll_votes pv WHERE pv.post_id = p.id) AS total_live_votes,
          (
            SELECT COALESCE(json_agg(
                json_build_object(
                    'id', c.id,
                    'author', cu.full_name,
                    'text', c.content,
                    'time', TO_CHAR(c.created_at, 'Mon DD, YYYY'),
                    'avatarGradient', 'theme-primary-gradient'
                ) ORDER BY c.created_at ASC
            ), '[]'::json)
            FROM comments c
            JOIN users cu ON c.user_id = cu.id
            WHERE c.post_id = p.id
          ) AS comments_list
       FROM posts p
       LEFT JOIN users u ON p.author_id = u.id
       LEFT JOIN user_profiles up ON u.id = up.user_id
       %s
       ORDER BY %s 
       LIMIT 30`, whereClause, orderBy)

	rows, err := config.DB.Query(context.Background(), query, queryArgs...)
	if err != nil {
		fmt.Printf("[CRITICAL ERROR] Feed Query Failed: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load feed"})
		return
	}
	defer rows.Close()

	var posts []map[string]interface{}

	for rows.Next() {
		var id, authorName, authorHeadline, avatarGradient, timePosted, content, postType string
		var tagsBytes, mediaBytes, commentsBytes []byte
		var likes, comments, reposts, totalLiveVotes int
		var isLiked, isAI, userVoted bool
		var selectedOption interface{}

		err := rows.Scan(
			&id, &authorName, &authorHeadline, &avatarGradient, &timePosted,
			&content, &postType, &tagsBytes, &mediaBytes,
			&likes, &comments, &reposts, &isLiked, &isAI,
			&userVoted, &selectedOption, &totalLiveVotes, &commentsBytes,
		)
		if err != nil {
			continue
		}

		if isAI {
			avatarGradient = "from-purple-500 to-pink-500"
		}

		var tags []string
		json.Unmarshal(tagsBytes, &tags)

		var media map[string]interface{}
		json.Unmarshal(mediaBytes, &media)
		if media == nil {
			media = make(map[string]interface{})
		}

		var commentsList []map[string]interface{}
		json.Unmarshal(commentsBytes, &commentsList)

		// Construct Post Map matching frontend TypeScript interface perfectly
		postMap := map[string]interface{}{
			"id": id,
			"author": map[string]interface{}{
				"id":             "author-" + id, // Mocked ID for UI linking
				"name":           authorName,
				"headline":       authorHeadline,
				"time":           timePosted,
				"avatarGradient": avatarGradient,
				"isAi":           isAI,
			},
			"content":      content,
			"type":         postType,
			"tags":         tags,
			"isLiked":      isLiked,
			"commentsList": commentsList,
			"metrics": map[string]interface{}{
				"likes":    likes,
				"comments": comments,
				"reposts":  reposts,
			},
		}

		// Handle Optional Media payload (B2 Bucket Images) with Presigned URLs
		if fileKey, ok := media["mediaUrl"].(string); ok {
			// Check if it's already a full URL (to prevent breaking old posts in the DB)
			if strings.HasPrefix(fileKey, "http") {
				postMap["mediaUrl"] = fileKey
			} else {
				// It's a private key! Generate the secure 1-hour link on the fly
				signedUrl, err := storage.GetPresignedURL(fileKey)
				if err == nil {
					postMap["mediaUrl"] = signedUrl
				} else {
					fmt.Printf("[DEBUG] Failed to sign URL for %s: %v\n", fileKey, err)
					postMap["mediaUrl"] = nil
				}
			}
		}

		if repostedBy, ok := media["repostedBy"].(string); ok {
			postMap["repostedBy"] = repostedBy
		}

		// Hydrate Polls
		if postType == "poll" {
			media["userVoted"] = userVoted
			if userVoted && selectedOption != nil {
				media["selectedOptionIdx"] = selectedOption
			}

			if optionsRaw, ok := media["options"].([]interface{}); ok {
				baseVotes, _ := media["totalVotes"].(float64)
				grandTotal := int(baseVotes) + totalLiveVotes
				media["totalVotes"] = grandTotal

				votesMap := make(map[int]int)
				vRows, err := config.DB.Query(context.Background(), "SELECT option_index, COUNT(*) FROM poll_votes WHERE post_id=$1 GROUP BY option_index", id)
				if err == nil {
					for vRows.Next() {
						var idx, cnt int
						if err := vRows.Scan(&idx, &cnt); err == nil {
							votesMap[idx] = cnt
						}
					}
					vRows.Close()
				}

				var processedOptions []map[string]interface{}
				for i, optRaw := range optionsRaw {
					if opt, ok := optRaw.(map[string]interface{}); ok {
						origPerc, _ := opt["percentage"].(float64)
						approxOrigVotes := (origPerc / 100.0) * baseVotes
						liveVotesForOpt := votesMap[i]

						newPerc := 0
						if grandTotal > 0 {
							newPerc = int(((approxOrigVotes + float64(liveVotesForOpt)) / float64(grandTotal)) * 100)
						}
						opt["percentage"] = newPerc
						processedOptions = append(processedOptions, opt)
					}
				}
				media["options"] = processedOptions
			}
			postMap["poll"] = media
		} else if postType == "job" {
			postMap["jobCard"] = media
		}

		posts = append(posts, postMap)
	}

	if posts == nil {
		posts = []map[string]interface{}{}
	}

	c.JSON(http.StatusOK, posts)
}
func CreatePost(c *gin.Context) {
	startTime := time.Now()
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	// Log post creation attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeCreatePost,
			Status:       notifications.ActivityStatusPending,
			Description:  "Attempting to create a new post",
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("post"),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	var content, postType string
	var tags []string
	mediaPayload := make(map[string]interface{})

	// Handle both JSON and Multipart Form (Files) elegantly
	contentType := c.GetHeader("Content-Type")

	if strings.HasPrefix(contentType, "multipart/form-data") {
		// Parse form fields
		err := c.Request.ParseMultipartForm(10 << 20) // 10 MB limit
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to parse form"})
			return
		}

		content = c.PostForm("content")
		postType = c.PostForm("postType")
		if tagsStr := c.PostForm("tags"); tagsStr != "" {
			json.Unmarshal([]byte(tagsStr), &tags)
		}

		// Handle Media Upload to B2
		file, err := c.FormFile("media")
		if err == nil {
			// Upload via your storage service
			publicURL, uploadErr := storage.UploadFile(file, "feed_media")
			if uploadErr != nil {
				fmt.Printf("[STORAGE ERROR]: %v\n", uploadErr)
			} else {
				mediaPayload["mediaUrl"] = publicURL
			}
		}

	} else {
		// Strict JSON parsing (e.g. for pure text/poll posts from frontend)
		var input struct {
			Content      string                 `json:"content" binding:"required"`
			Tags         []string               `json:"tags"`
			PostType     string                 `json:"postType"`
			MediaPayload map[string]interface{} `json:"mediaPayload"`
		}
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
			return
		}
		content = input.Content
		postType = input.PostType
		tags = input.Tags
		if input.MediaPayload != nil {
			mediaPayload = input.MediaPayload
		}
	}

	if postType == "" {
		postType = "text"
	}

	if !allowedPostTypes[postType] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post type"})
		return
	}

	tagsBytes, _ := json.Marshal(tags)
	mediaBytes, _ := json.Marshal(mediaPayload)

	query := `
       INSERT INTO posts (author_id, content, post_type, tags, media_payload) 
       VALUES ($1, $2, $3, $4, $5)`

	_, err := config.DB.Exec(context.Background(), query, userID, content, postType, tagsBytes, mediaBytes)
	if err != nil {
		fmt.Printf("[CRITICAL] Create Post Failed: %v\n", err)
		errMsg := fmt.Sprintf("Failed to publish post: %v", err)
		go func() {
			logInput := notifications.LogActivityInput{
				UserID:       uuid.MustParse(userIDStr),
				Type:         notifications.ActivityTypeCreatePost,
				Status:       notifications.ActivityStatusFailure,
				Description:  "Post creation failed",
				IPAddress:    c.ClientIP(),
				UserAgent:    c.Request.UserAgent(),
				ErrorMessage: &errMsg,
			}
			_ = notifications.LogActivity(context.Background(), logInput)
		}()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to publish post"})
		return
	}

	// Log successful post creation
	duration := time.Since(startTime).Milliseconds()
	go func() {
		contentPreview := content
		if len(content) > 100 {
			contentPreview = content[:100] + "..."
		}
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeCreatePost,
			Status:       notifications.ActivityStatusSuccess,
			Description:  fmt.Sprintf("Created post (%s): %s", postType, contentPreview),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("post"),
			DurationMs:   &duration,
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	c.JSON(http.StatusOK, gin.H{"message": "Post published successfully"})
}

func AddComment(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	postID := c.Param("id")

	var input struct {
		Content string `json:"content" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid content"})
		return
	}

	// Log comment creation attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeCommentPost,
			Status:       notifications.ActivityStatusPending,
			Description:  "Attempting to add a comment",
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("post"),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	ctx := context.Background()
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Transaction failed"})
		return
	}
	defer tx.Rollback(ctx)

	if _, err = tx.Exec(ctx, "INSERT INTO comments (post_id, user_id, content) VALUES ($1, $2, $3)", postID, userID, input.Content); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add comment"})
		return
	}

	if _, err = tx.Exec(ctx, "UPDATE posts SET comments_count = comments_count + 1 WHERE id=$1", postID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update comment count"})
		return
	}

	if err = tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save comment"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Comment added"})
}

func RepostPost(c *gin.Context) {
	userID, _ := c.Get("userID")
	postID := c.Param("id")
	ctx := context.Background()

	var reposterName string
	if err := config.DB.QueryRow(ctx, "SELECT full_name FROM users WHERE id = $1", userID).Scan(&reposterName); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load user"})
		return
	}

	// 2. Begin Transaction
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Transaction failed"})
		return
	}
	defer tx.Rollback(ctx)

	// 3. Increment original post metrics
	_, err = tx.Exec(ctx, "UPDATE posts SET reposts_count = reposts_count + 1 WHERE id = $1", postID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update metrics"})
		return
	}

	// 4. Clone post into a new record, adding "repostedBy" into media_payload
	cloneQuery := `
            INSERT INTO posts (author_id, content, post_type, tags, media_payload, is_ai, ai_persona_name, ai_persona_headline)
            SELECT $1, content, post_type, tags, 
                   jsonb_set(COALESCE(media_payload::jsonb, '{}'::jsonb), '{repostedBy}', to_jsonb($2::text)), 
                   is_ai, ai_persona_name, ai_persona_headline
            FROM posts WHERE id = $3
        `
	_, err = tx.Exec(ctx, cloneQuery, reposterName, postID)
	if err != nil {
		fmt.Printf("[REPOST CLONE ERROR]: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to clone post"})
		return
	}

	if err = tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to complete repost"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Successfully reposted"})
}

func ToggleLike(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	postID := c.Param("id")
	ctx := context.Background()

	// Log like/unlike attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeLikePost,
			Status:       notifications.ActivityStatusPending,
			Description:  "Toggling like on post",
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("post"),
		}
		_ = notifications.LogActivity(ctx, logInput)
	}()

	var exists bool
	if err := config.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM post_likes WHERE post_id=$1 AND user_id=$2)`, postID, userID).Scan(&exists); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Transaction failed"})
		return
	}
	defer tx.Rollback(ctx)

	if exists {
		if _, err = tx.Exec(ctx, "DELETE FROM post_likes WHERE post_id=$1 AND user_id=$2", postID, userID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unlike post"})
			return
		}
		if _, err = tx.Exec(ctx, "UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id=$1", postID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update like count"})
			return
		}
	} else {
		if _, err = tx.Exec(ctx, "INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)", postID, userID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to like post"})
			return
		}
		if _, err = tx.Exec(ctx, "UPDATE posts SET likes_count = likes_count + 1 WHERE id=$1", postID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update like count"})
			return
		}
	}

	if err = tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save like action"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"liked": !exists})
}

func VotePoll(c *gin.Context) {
	userID, _ := c.Get("userID")
	postID := c.Param("id")

	var input struct {
		OptionIndex int `json:"optionIndex"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid option selection"})
		return
	}

	if input.OptionIndex < 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid option selection"})
		return
	}

	ctx := context.Background()
	_, err := config.DB.Exec(
		ctx,
		`INSERT INTO poll_votes (post_id, user_id, option_index) VALUES ($1, $2, $3)`,
		postID,
		userID,
		input.OptionIndex,
	)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "You have already voted on this poll!"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Vote recorded successfully"})
}

func ToggleFollow(c *gin.Context) {
	requesterID, _ := c.Get("userID")
	targetUserID := c.Param("userId")
	ctx := context.Background()

	var exists bool
	if err := config.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM connections WHERE requester_id=$1 AND recipient_id=$2)`, requesterID, targetUserID).Scan(&exists); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	if exists {
		if _, err := config.DB.Exec(ctx, "DELETE FROM connections WHERE requester_id=$1 AND recipient_id=$2", requesterID, targetUserID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unfollow user"})
			return
		}
	} else {
		if _, err := config.DB.Exec(ctx, "INSERT INTO connections (requester_id, recipient_id, status) VALUES ($1, $2, 'accepted')", requesterID, targetUserID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to follow user"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"following": !exists})
}

// ============================================================================
// SIDEBAR & TOPICS
// ============================================================================

func GetFollowedTags(c *gin.Context) {
	userID, _ := c.Get("userID")
	rows, err := config.DB.Query(context.Background(), "SELECT tag FROM user_followed_tags WHERE user_id = $1 ORDER BY tag ASC", userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load followed topics"})
		return
	}
	defer rows.Close()

	tags := []string{}
	for rows.Next() {
		var tag string
		if err := rows.Scan(&tag); err == nil {
			tags = append(tags, tag)
		}
	}
	c.JSON(http.StatusOK, tags)
}

func ToggleFollowTag(c *gin.Context) {
	userID, _ := c.Get("userID")
	var input struct {
		Tag string `json:"tag" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tag string is required"})
		return
	}

	ctx := context.Background()
	var exists bool
	if err := config.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM user_followed_tags WHERE user_id=$1 AND tag=$2)", userID, input.Tag).Scan(&exists); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	if exists {
		if _, err := config.DB.Exec(ctx, "DELETE FROM user_followed_tags WHERE user_id=$1 AND tag=$2", userID, input.Tag); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unfollow topic"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"followed": false})
		return
	}

	if _, err := config.DB.Exec(ctx, "INSERT INTO user_followed_tags (user_id, tag) VALUES ($1, $2)", userID, input.Tag); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to follow topic"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"followed": true})
}

func GetSidebarData(c *gin.Context) {
	userID, _ := c.Get("userID")
	ctx := context.Background()

	query := `
       SELECT u.id, u.full_name, COALESCE(up.headline, 'Member') 
       FROM users u 
       LEFT JOIN user_profiles up ON u.id = up.user_id 
       WHERE u.id != $1 
       AND NOT EXISTS (
           SELECT 1 FROM connections WHERE requester_id = $1 AND recipient_id = u.id
       )
       ORDER BY RANDOM()
       LIMIT 4` // Increased limit for better UI

	rows, err := config.DB.Query(ctx, query, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch suggestions"})
		return
	}
	defer rows.Close()

	var suggestions []map[string]string
	for rows.Next() {
		var id, name, role string
		if err := rows.Scan(&id, &name, &role); err != nil {
			fmt.Printf("[SIDEBAR SCAN ERROR]: %v\n", err)
			continue
		}

		suggestions = append(suggestions, map[string]string{
			"id":   id,
			"name": name,
			"role": role,
		})
	}

	if suggestions == nil {
		suggestions = []map[string]string{}
	}

	c.JSON(http.StatusOK, gin.H{
		"suggestions": suggestions,
		"trending": []map[string]interface{}{
			{"topic": "Tech Hiring 2026", "readers": "14k", "trend": "up"},
			{"topic": "AI Agents replacing QA?", "readers": "9k", "trend": "up"},
			{"topic": "Spring Boot 4.0 Released", "readers": "11k", "trend": "neutral"},
		},
	})
}

// ============================================================================
// AI AGENT LOGIC
// ============================================================================

func DraftAIPost(c *gin.Context) {
	var input struct {
		Topic string `json:"topic"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing topic"})
		return
	}

	ctx := context.Background()
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to initialize AI client"})
		return
	}

	prompt := "Topic: " + input.Topic + ". Write a 2-paragraph professional LinkedIn style post with 3 hashtags."

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", []*genai.Content{
		{Parts: []*genai.Part{{Text: prompt}}},
	}, nil)

	if err != nil || len(result.Candidates) == 0 {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate draft"})
		return
	}

	draft := result.Candidates[0].Content.Parts[0].Text
	c.JSON(http.StatusOK, gin.H{"draft": draft})
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}

var isAgentRunning bool

func TriggerAgenticPost(c *gin.Context) {
	if isAgentRunning {
		c.JSON(http.StatusConflict, gin.H{"message": "Agent loop is already running!"})
		return
	}
	isAgentRunning = true

	c.JSON(http.StatusOK, gin.H{"message": "Agentic auto-poster started!"})

	go func() {
		ticker := time.NewTicker(3 * time.Minute) // 3 minutes to avoid burning quotas
		defer ticker.Stop()

		for range ticker.C {
			ctx := context.Background()
			client, err := genai.NewClient(ctx, nil)
			if err != nil {
				continue
			}

			schema := &genai.Schema{
				Type: genai.TypeObject,
				Properties: map[string]*genai.Schema{
					"authorName":     {Type: genai.TypeString, Description: "A realistic human full name."},
					"authorHeadline": {Type: genai.TypeString, Description: "A realistic professional job title."},
					"postType":       {Type: genai.TypeString, Description: "MUST be exactly one of: 'text', 'poll', or 'job'."},
					"content":        {Type: genai.TypeString, Description: "The post body. Can be a strong opinion, career advice, tech trend, or job description."},
					"tags": {
						Type:        genai.TypeArray,
						Items:       &genai.Schema{Type: genai.TypeString},
						Description: "2 or 3 relevant hashtags. Crucial: Include hash prefix symbol (e.g. #ReactJS).",
					},
					"jobTitle":    {Type: genai.TypeString, Description: "Provide an empty string '' if postType is not 'job'."},
					"jobLocation": {Type: genai.TypeString, Description: "Provide an empty string '' if postType is not 'job'."},
					"jobSalary":   {Type: genai.TypeString, Description: "Provide an empty string '' if postType is not 'job'."},
					"pollOption1": {Type: genai.TypeString, Description: "Provide an empty string '' if postType is not 'poll'."},
					"pollOption2": {Type: genai.TypeString, Description: "Provide an empty string '' if postType is not 'poll'."},
					"pollOption3": {Type: genai.TypeString, Description: "Provide an empty string '' if postType is not 'poll'."},
				},
				Required: []string{
					"authorName", "authorHeadline", "postType", "content", "tags",
					"jobTitle", "jobLocation", "jobSalary", "pollOption1", "pollOption2", "pollOption3",
				},
			}

			configObj := &genai.GenerateContentConfig{
				ResponseMIMEType: "application/json",
				ResponseSchema:   schema,
				Temperature:      genai.Ptr(float32(0.85)),
			}

			prompt := `Act as a professional on a tech networking site. Generate a dynamic social media post. Choose randomly between a strong career opinion, generic industry news, or an active job hiring notice. Remember rules for poll and job fields.`

			result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", []*genai.Content{
				{Parts: []*genai.Part{{Text: prompt}}},
			}, configObj)

			if err != nil || len(result.Candidates) == 0 {
				continue
			}

			var p struct {
				AuthorName     string   `json:"authorName"`
				AuthorHeadline string   `json:"authorHeadline"`
				PostType       string   `json:"postType"`
				Content        string   `json:"content"`
				Tags           []string `json:"tags"`
				JobTitle       string   `json:"jobTitle"`
				JobLocation    string   `json:"jobLocation"`
				JobSalary      string   `json:"jobSalary"`
				PollOption1    string   `json:"pollOption1"`
				PollOption2    string   `json:"pollOption2"`
				PollOption3    string   `json:"pollOption3"`
			}

			json.Unmarshal([]byte(result.Candidates[0].Content.Parts[0].Text), &p)

			mediaPayload := make(map[string]interface{})

			if p.PostType == "job" {
				mediaPayload["title"] = p.JobTitle
				mediaPayload["location"] = p.JobLocation
				mediaPayload["salary"] = p.JobSalary
				mediaPayload["match"] = rand.Intn(20) + 80
			} else if p.PostType == "poll" {
				mediaPayload["totalVotes"] = rand.Intn(5000) + 100
				p1 := rand.Intn(60) + 10
				p2 := rand.Intn(100-p1-10) + 10
				p3 := 100 - p1 - p2
				mediaPayload["options"] = []map[string]interface{}{
					{"text": p.PollOption1, "percentage": p1},
					{"text": p.PollOption2, "percentage": p2},
					{"text": p.PollOption3, "percentage": p3},
				}
			}

			tags, _ := json.Marshal(p.Tags)
			media, _ := json.Marshal(mediaPayload)

			query := `
                INSERT INTO posts (content, post_type, tags, media_payload, is_ai, ai_persona_name, ai_persona_headline) 
                VALUES ($1, $2, $3, $4, TRUE, $5, $6)`

			if _, err := config.DB.Exec(ctx, query, p.Content, p.PostType, tags, media, p.AuthorName, p.AuthorHeadline); err != nil {
				fmt.Printf("[AGENT POST ERROR] Failed to insert AI post: %v\n", err)
			}
		}
	}()
}
