package feed

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math/rand"
	"net/http"
	"time"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"google.golang.org/genai"
)

var allowedPostTypes = map[string]bool{
	"text": true,
	"poll": true,
	"job":  true,
}

// GetFeed retrieves the social timeline with dynamic filters and sorting options.
func GetFeed(c *gin.Context) {
	userID, _ := c.Get("userID")
	filter := c.Query("sort")
	selectedTag := c.Query("tag") // Read optional ?tag=#ReactJS filter query parameters

	orderBy := "p.created_at DESC"
	if filter == "Top" {
		orderBy = "(p.likes_count + p.comments_count) DESC, p.created_at DESC"
	}

	// Dynamic conditional filtering logic mapping
	whereClause := "WHERE 1=1"
	var queryArgs []interface{}
	queryArgs = append(queryArgs, userID) // $1 is always userID

	if selectedTag != "" {
		whereClause += " AND p.tags @> $2::jsonb"
		tagJSON, _ := json.Marshal([]string{selectedTag})
		queryArgs = append(queryArgs, string(tagJSON)) // $2 maps containment criteria string
	}

	query := fmt.Sprintf(`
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
          p.is_ai,
          EXISTS(SELECT 1 FROM poll_votes pv WHERE pv.post_id = p.id AND pv.user_id = $1) AS user_voted,
          (SELECT pv.option_index FROM poll_votes pv WHERE pv.post_id = p.id AND pv.user_id = $1 LIMIT 1) AS selected_option,
          (SELECT COUNT(*) FROM poll_votes pv WHERE pv.post_id = p.id) AS total_live_votes
       FROM posts p
       LEFT JOIN users u ON p.author_id = u.id
       LEFT JOIN user_profiles up ON u.id = up.user_id
       %s
       ORDER BY %s 
       LIMIT 20`, whereClause, orderBy)

	rows, err := config.DB.Query(context.Background(), query, queryArgs...)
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
		var userVoted bool
		var selectedOption interface{}
		var totalLiveVotes int

		err := rows.Scan(
			&p.ID, &p.Author.Name, &p.Author.Headline, &p.Author.AvatarGradient, &p.Author.Time,
			&p.Content, &p.Type, &tagsBytes, &mediaBytes,
			&p.Metrics.Likes, &p.Metrics.Comments, &p.Metrics.Reposts, &p.IsLiked, &p.Author.IsAI,
			&userVoted, &selectedOption, &totalLiveVotes,
		)
		if err != nil {
			continue
		}

		if p.Author.IsAI {
			p.Author.AvatarGradient = "from-purple-500 to-pink-500"
		}

		if len(tagsBytes) > 0 {
			_ = json.Unmarshal(tagsBytes, &p.Tags)
		}
		if len(mediaBytes) > 0 {
			_ = json.Unmarshal(mediaBytes, &media)
		}

		if p.Type == "poll" && media != nil {
			media["userVoted"] = userVoted
			if userVoted && selectedOption != nil {
				media["selectedOptionIdx"] = selectedOption
			}

			if optionsRaw, ok := media["options"].([]interface{}); ok {
				baseVotes, _ := media["totalVotes"].(float64)
				grandTotal := int(baseVotes) + totalLiveVotes
				media["totalVotes"] = grandTotal

				votesMap := make(map[int]int)
				vRows, _ := config.DB.Query(context.Background(), "SELECT option_index, COUNT(*) FROM poll_votes WHERE post_id=$1 GROUP BY option_index", p.ID)
				for vRows != nil && vRows.Next() {
					var idx, cnt int
					vRows.Scan(&idx, &cnt)
					votesMap[idx] = cnt
				}
				if vRows != nil {
					vRows.Close()
				}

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
					}
				}
			}
			p.Poll = media
		}

		if p.Type == "job" {
			p.JobCard = media
		}

		posts = append(posts, p)
	}

	c.JSON(http.StatusOK, posts)
}

// GetFollowedTags returns a list of unique tags followed by the current user
func GetFollowedTags(c *gin.Context) {
	userID, _ := c.Get("userID")
	ctx := context.Background()

	rows, err := config.DB.Query(ctx, "SELECT tag FROM user_followed_tags WHERE user_id = $1 ORDER BY tag ASC", userID)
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

// ToggleFollowTag manages adding or removing interest hashtags dynamically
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
	_ = config.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM user_followed_tags WHERE user_id=$1 AND tag=$2)", userID, input.Tag).Scan(&exists)

	if exists {
		_, err := config.DB.Exec(ctx, "DELETE FROM user_followed_tags WHERE user_id=$1 AND tag=$2", userID, input.Tag)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unfollow topic"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"followed": false})
	} else {
		_, err := config.DB.Exec(ctx, "INSERT INTO user_followed_tags (user_id, tag) VALUES ($1, $2)", userID, input.Tag)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to follow topic"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"followed": true})
	}
}

// VotePoll securely records a user's selection on a poll post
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

	ctx := context.Background()
	query := `INSERT INTO poll_votes (post_id, user_id, option_index) VALUES ($1, $2, $3)`

	_, err := config.DB.Exec(ctx, query, postID, userID, input.OptionIndex)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "You have already voted on this poll!"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Vote recorded successfully"})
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
       LIMIT 3`

	rows, err := config.DB.Query(ctx, query, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch suggestions"})
		return
	}
	defer rows.Close()

	type Suggestion struct {
		ID   string `json:"id"`
		Name string `json:"name"`
		Role string `json:"role"`
	}

	var suggestions []Suggestion
	for rows.Next() {
		var s Suggestion
		rows.Scan(&s.ID, &s.Name, &s.Role)
		suggestions = append(suggestions, s)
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

var isAgentRunning bool

// TriggerAgenticPost generates and publishes autonomous posts every 10 seconds in the background.
func TriggerAgenticPost(c *gin.Context) {
	if isAgentRunning {
		c.JSON(http.StatusConflict, gin.H{"message": "Agent loop is already running!"})
		return
	}
	isAgentRunning = true

	c.JSON(http.StatusOK, gin.H{"message": "Agentic auto-poster started! It will post Text, Polls, and Jobs."})

	go func() {
		ticker := time.NewTicker(1 * time.Minute) // Slowed to 1 minute to respect request quotas safely
		defer ticker.Stop()

		fmt.Println("🚀 Agentic background spooler started (Opinions, Polls, Jobs)...")

		for range ticker.C {
			ctx := context.Background()
			client, err := genai.NewClient(ctx, nil)
			if err != nil {
				fmt.Println("❌ Agent Error: failed to initialize AI client:", err)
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
						Description: "2 or 3 relevant hashtags. Crucial: Include hash prefix symbol (e.g. #ReactJS, #Tech, #Golang).",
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

			prompt := `Act as a professional on a tech networking site. Generate a dynamic social media post.
            Choose randomly between a strong career opinion, a software engineering debate, generic industry news, or an active job hiring notice.
            
            CRITICAL RULES FOR CONDITIONAL FIELDS:
            1. If postType is 'poll', provide 3 distinct choice phrases in pollOption1, pollOption2, and pollOption3. Keep job fields as "".
            2. If postType is 'job', provide detailed text values for jobTitle, jobLocation, and jobSalary. Keep poll fields as "".
            3. If postType is 'text', all conditional strings (job and poll fields) MUST be exactly "".`

			result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", []*genai.Content{
				{Parts: []*genai.Part{{Text: prompt}}},
			}, configObj)

			if err != nil {
				fmt.Printf("❌ Agent Generation Error: %v\n", err)
				continue
			}

			if len(result.Candidates) == 0 || len(result.Candidates[0].Content.Parts) == 0 {
				fmt.Println("❌ Agent Error: Gemini returned an empty candidate list or blocked content.")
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

			rawJSON := result.Candidates[0].Content.Parts[0].Text
			if err := json.Unmarshal([]byte(rawJSON), &p); err != nil {
				fmt.Printf("❌ Agent Error: structural parsing failed. Raw text: %s | Error: %v\n", rawJSON, err)
				continue
			}

			mediaPayload := make(map[string]interface{})

			if p.PostType == "job" {
				if p.JobTitle == "" {
					p.JobTitle = "Software Engineer"
				}
				if p.JobLocation == "" {
					p.JobLocation = "Remote"
				}
				if p.JobSalary == "" {
					p.JobSalary = "Competitive"
				}

				mediaPayload["title"] = p.JobTitle
				mediaPayload["location"] = p.JobLocation
				mediaPayload["salary"] = p.JobSalary
				mediaPayload["match"] = rand.Intn(20) + 80
			} else if p.PostType == "poll" {
				if p.PollOption1 == "" {
					p.PollOption1 = "Yes"
				}
				if p.PollOption2 == "" {
					p.PollOption2 = "No"
				}
				if p.PollOption3 == "" {
					p.PollOption3 = "It depends"
				}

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
				fmt.Println("❌ Agent Error: failed to save agentic post to database", err)
				continue
			}

			fmt.Printf("✅ Agent successfully posted a [%s] as '%s'!\n", p.PostType, p.AuthorName)
		}
	}()
}
