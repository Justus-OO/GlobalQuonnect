package messages

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/notifications"
	"global-konnect-api/storage"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"google.golang.org/genai"
)

// =========================
// Data Structures
// =========================

// Helper to format file sizes (e.g., 2.4 MB)
func formatFileSize(bytes int64) string {
	const unit = 1024
	if bytes < unit {
		return fmt.Sprintf("%d B", bytes)
	}
	div, exp := int64(unit), 0
	for n := bytes / unit; n >= unit; n /= unit {
		div *= unit
		exp++
	}
	return fmt.Sprintf("%.1f %cB", float64(bytes)/float64(div), "KMGTPE"[exp])
}

func GetConversations(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	query := `
       SELECT 
          c.id, 
          COALESCE(u.full_name, 'GlobalKonnect AI') AS contact_name, 
          COALESCE(up.headline, 'Application Assistant') AS contact_headline, 
          COALESCE(up.experience->0->>'company', 'System') AS company,
          COALESCE((SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY created_at DESC LIMIT 1), 'No messages yet') AS last_message,
          COALESCE((SELECT TO_CHAR(created_at, 'HH12:MI AM') FROM messages m WHERE m.conversation_id = c.id ORDER BY created_at DESC LIMIT 1), '') AS last_time,
          (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND (m.sender_id != $1 OR m.sender_id IS NULL) AND m.is_read = FALSE) AS unread_count,
          COALESCE(c.job_title, '') AS job_title, 
          COALESCE(c.job_salary, '') AS job_salary, 
          COALESCE(c.job_location, '') AS job_location, 
          COALESCE(c.status, '') AS job_status, 
          COALESCE(c.next_step, '') AS next_step, 
          c.is_ai_chat
       FROM conversations c
       LEFT JOIN users u ON (u.id = c.recruiter_id OR u.id = c.seeker_id) AND u.id != $1
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE c.recruiter_id = $1 OR c.seeker_id = $1
       ORDER BY COALESCE((SELECT MAX(m.created_at) FROM messages m WHERE m.conversation_id = c.id), c.created_at) DESC
    `

	rows, err := config.DB.Query(context.Background(), query, userIDStr)
	if err != nil {
		fmt.Printf("[MESSAGES DB ERROR] Failed to fetch conversations: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load conversations"))
		return
	}
	defer rows.Close()

	var convos []Conversation
	for rows.Next() {
		var convo Conversation
		err := rows.Scan(
			&convo.ID, &convo.Name, &convo.Role, &convo.Company,
			&convo.LastMessage, &convo.Timestamp, &convo.UnreadCount,
			&convo.JobContext.Title, &convo.JobContext.Salary, &convo.JobContext.Location,
			&convo.JobContext.Status, &convo.JobContext.NextStep, &convo.IsAIChat,
		)
		if err != nil {
			fmt.Printf("[MESSAGES ROW SCAN ERROR]: %v\n", err)
			continue
		}

		if convo.IsAIChat {
			convo.AvatarGradient = "from-indigo-500 to-purple-500"
			convo.IsOnline = true
		} else {
			convo.AvatarGradient = "from-blue-500 to-cyan-500"
			convo.IsOnline = false
		}
		convos = append(convos, convo)
	}

	if convos == nil {
		convos = []Conversation{}
	}
	c.JSON(http.StatusOK, convos)
}

func GetChatHistory(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	conversationID := c.Param("id")

	var isParticipant bool
	if err := config.DB.QueryRow(context.Background(), `
		SELECT EXISTS(
			SELECT 1 FROM conversations 
			WHERE id = $1 AND (recruiter_id = $2 OR seeker_id = $2)
		)
	`, conversationID, userIDStr).Scan(&isParticipant); err != nil || !isParticipant {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Unauthorized conversation access"})
		return
	}

	_, err := config.DB.Exec(context.Background(),
		"UPDATE messages SET is_read = TRUE WHERE conversation_id = $1 AND (sender_id != $2 OR sender_id IS NULL) AND is_read = FALSE",
		conversationID, userIDStr)
	if err != nil {
		fmt.Printf("[MESSAGES DB ERROR] Failed to mark read: %v\n", err)
	}

	query := `
       SELECT id, COALESCE(sender_id::text, 'SYSTEM'), content, TO_CHAR(created_at, 'Mon DD, HH12:MI AM'), is_read, attachment_data 
       FROM messages 
       WHERE conversation_id = $1 
       ORDER BY created_at ASC
    `

	rows, err := config.DB.Query(context.Background(), query, conversationID)
	if err != nil {
		fmt.Printf("[MESSAGES DB ERROR] Fetch history failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load chat history"))
		return
	}
	defer rows.Close()

	var messages []Message
	for rows.Next() {
		var msg Message
		var dbSenderID string
		var isRead bool
		var attachmentJSON []byte

		err := rows.Scan(&msg.ID, &dbSenderID, &msg.Text, &msg.Time, &isRead, &attachmentJSON)
		if err != nil {
			fmt.Printf("[MESSAGES ROW SCAN ERROR]: %v\n", err)
			continue
		}

		if dbSenderID == userIDStr {
			msg.Sender = "me"
			msg.Status = map[bool]string{true: "read", false: "delivered"}[isRead]
		} else {
			msg.Sender = "them"
			msg.Status = "read"
		}

		if len(attachmentJSON) > 0 {
			var att AttachmentData
			if err := json.Unmarshal(attachmentJSON, &att); err == nil {
				msg.Attachment = &att
			}
		}

		messages = append(messages, msg)
	}

	if messages == nil {
		messages = []Message{}
	}
	c.JSON(http.StatusOK, messages)
}

func SendMessage(c *gin.Context) {
	startTime := time.Now()
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	conversationID := c.Param("id")

	// Log message send attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeMessageSend,
			Status:       notifications.ActivityStatusPending,
			Description:  fmt.Sprintf("Attempting to send message in conversation: %s", conversationID),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("message"),
			ResourceID:   uuidPtr(uuid.MustParse(conversationID)),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	var textContent string
	var attachment *AttachmentData

	// 1. DYNAMIC PAYLOAD ROUTING
	// Use HasPrefix because Content-Type for multipart includes "; boundary=..."
	contentType := c.GetHeader("Content-Type")
	isMultipart := strings.HasPrefix(contentType, "multipart/form-data")

	fmt.Printf("[DEBUG] SendMessage invoked. Content-Type: %s | IsMultipart: %v\n", contentType, isMultipart)

	if isMultipart {
		// --- HANDLE PHYSICAL FILE UPLOADS ---
		textContent = c.PostForm("text")
		attType := c.PostForm("attachmentType")
		file, err := c.FormFile("file")

		if err != nil {
			fmt.Printf("[MULTIPART FORM ERROR] Failed to parse file from request: %v\n", err)
			c.AbortWithError(http.StatusBadRequest, errors.New("Invalid file upload payload"))
			return
		}

		if file != nil && attType != "" {
			fmt.Printf("[DEBUG] Processing file: %s (Type: %s)\n", file.Filename, attType)

			folderPath := fmt.Sprintf("chat_attachments/%s", conversationID)
			fileURL, uploadErr := storage.UploadFile(file, folderPath)
			if uploadErr != nil {
				fmt.Printf("[STORAGE ERROR] Failed to upload: %v\n", uploadErr)
				c.AbortWithError(http.StatusInternalServerError, errors.New("Storage upload failed"))
				return
			}

			attachment = &AttachmentData{
				Type:     attType,
				URL:      fileURL,
				FileName: file.Filename,
				FileSize: formatFileSize(file.Size),
			}
		}
	} else {
		// --- HANDLE STANDARD JSON OR POLLS ---
		var input struct {
			Text       string          `json:"text"`
			Attachment *AttachmentData `json:"attachment"`
		}

		if err := c.ShouldBindJSON(&input); err != nil {
			fmt.Printf("[JSON ERROR] Failed to bind JSON: %v\n", err)
			c.AbortWithError(http.StatusBadRequest, err)
			return
		}
		textContent = input.Text
		attachment = input.Attachment
	}

	// Format attachment for Database (JSONB)
	var attachmentJSON interface{} = nil
	if attachment != nil {
		jsonBytes, _ := json.Marshal(attachment)
		attachmentJSON = jsonBytes
	}

	// 2. Fetch conversation details
	var isAIChat bool
	var seekerID, recruiterID *string
	err := config.DB.QueryRow(context.Background(), `
		SELECT is_ai_chat, seeker_id, recruiter_id 
		FROM conversations 
		WHERE id = $1 AND (seeker_id = $2 OR recruiter_id = $2)
	`, conversationID, userIDStr).Scan(&isAIChat, &seekerID, &recruiterID)
	if err != nil {
		fmt.Printf("[DB ERROR] Failed to load conversation context: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to load conversation context"))
		return
	}

	// 3. Insert into DB
	var newMessageID, timestamp string
	query := `INSERT INTO messages (conversation_id, sender_id, content, attachment_data) VALUES ($1, $2, $3, $4) RETURNING id, TO_CHAR(created_at, 'Mon DD, HH12:MI AM')`
	err = config.DB.QueryRow(context.Background(), query, conversationID, userIDStr, textContent, attachmentJSON).Scan(&newMessageID, &timestamp)
	if err != nil {
		fmt.Printf("[DB ERROR] Insert failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to save message to DB"))
		return
	}

	// 4. Broadcast to WebSockets
	msgPayload := Message{
		ID:         newMessageID,
		Sender:     "them",
		Text:       textContent,
		Time:       timestamp,
		Status:     "delivered",
		Attachment: attachment,
	}

	var recipientID string
	if seekerID != nil && *seekerID != userIDStr {
		recipientID = *seekerID
	} else if recruiterID != nil && *recruiterID != userIDStr {
		recipientID = *recruiterID
	}

	if recipientID != "" {
		go Hub.SendToUser(recipientID, WSNotification{
			Type:           "NEW_MESSAGE",
			ConversationID: conversationID,
			Message:        msgPayload,
		})
	}

	if isAIChat {
		go triggerAIBotResponse(conversationID, userIDStr, textContent)
	}

	// Return successful dispatch
	msgPayload.Sender = "me"

	// Log successful message send
	duration := time.Since(startTime).Milliseconds()
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userIDStr),
			Type:         notifications.ActivityTypeMessageSend,
			Status:       notifications.ActivityStatusSuccess,
			Description:  fmt.Sprintf("Successfully sent message in conversation: %s (Recipients: %d)", conversationID, 1),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("message"),
			ResourceID:   uuidPtr(uuid.MustParse(newMessageID)),
			DurationMs:   &duration,
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	c.JSON(http.StatusOK, msgPayload)
}

func triggerAIBotResponse(conversationID string, userID string, userMessage string) {
	ctx := context.Background()

	var name, headline, about, skills string
	err := config.DB.QueryRow(ctx, `
       SELECT u.full_name, COALESCE(p.headline, ''), COALESCE(p.about, ''), COALESCE(p.skills::text, '[]')
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1
    `, userID).Scan(&name, &headline, &about, &skills)
	if err != nil {
		return
	}

	rows, err := config.DB.Query(ctx, `
       SELECT COALESCE(sender_id::text, 'SYSTEM'), content 
       FROM messages 
       WHERE conversation_id = $1 
       ORDER BY created_at ASC LIMIT 12
    `, conversationID)

	var chatContextHistory string
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var dbSender, content string
			if err := rows.Scan(&dbSender, &content); err != nil {
				return
			}
			if dbSender == userID {
				chatContextHistory += "User: " + content + "\n"
			} else {
				chatContextHistory += "AI Assistant: " + content + "\n"
			}
		}
		if err := rows.Err(); err != nil {
			return
		}
	}

	apiKey := config.Get("GEMINI_API_KEY", "")
	client, err := genai.NewClient(ctx, &genai.ClientConfig{
		APIKey: apiKey,
	})
	if err != nil {
		return
	}

	systemInstructions := fmt.Sprintf(`You are GlobalKonnect AI, an assistant helping this user with professional networking and career communication.

User profile:
- Name: %s
- Headline: %s
- About: %s
- Skills: %s

Write a concise, helpful response that fits the conversation context.`, name, headline, about, skills)

	payloadText := fmt.Sprintf("%s\n\nConversational Memory:\n%s\nCurrent inbound request: %s\n\nResponse:", systemInstructions, chatContextHistory, userMessage)

	contents := []*genai.Content{{
		Parts: []*genai.Part{{
			Text: payloadText,
		}},
	}}

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)
	if err != nil {
		return
	}

	var generatedResponse string
	if len(result.Candidates) > 0 && len(result.Candidates[0].Content.Parts) > 0 {
		generatedResponse = result.Candidates[0].Content.Parts[0].Text
	} else {
		generatedResponse = "I experienced a brief cognitive interruption."
	}

	var newMsgID, timestamp string
	err = config.DB.QueryRow(ctx,
		"INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, NULL, $2) RETURNING id, TO_CHAR(created_at, 'Mon DD, HH12:MI AM')",
		conversationID, generatedResponse).Scan(&newMsgID, &timestamp)

	if err != nil {
		return
	}

	Hub.SendToUser(userID, WSNotification{
		Type:           "NEW_MESSAGE",
		ConversationID: conversationID,
		Message: Message{
			ID:     newMsgID,
			Sender: "them",
			Text:   generatedResponse,
			Time:   timestamp,
			Status: "delivered",
		},
	})
}

// 5. Get Dynamic AI Draft Suggestion
func GetAIDraft(c *gin.Context) {
	ctx := context.Background()
	conversationID := c.Param("id")

	var lastMessage string
	err := config.DB.QueryRow(ctx, `
       SELECT content FROM messages 
       WHERE conversation_id = $1 
       ORDER BY created_at DESC LIMIT 1
    `, conversationID).Scan(&lastMessage)

	if err != nil {
		c.JSON(http.StatusOK, gin.H{"draft": "Yes, I would be very interested in exploring this role further. Let's connect!"})
		return
	}

	apiKey := config.Get("GEMINI_API_KEY", "")
	client, err := genai.NewClient(ctx, &genai.ClientConfig{
		APIKey: apiKey,
	})
	if err != nil {
		c.JSON(http.StatusOK, gin.H{"draft": "Perfect, let's schedule a time to meet."})
		return
	}

	prompt := fmt.Sprintf("Based on this single inbound message from a recruiter: '%s', generate a one-sentence professional, high-impact direct response draft for a candidate. Return ONLY the sentence text, no formatting, no wrapping quotes.", lastMessage)

	contents := []*genai.Content{{
		Parts: []*genai.Part{{
			Text: prompt,
		}},
	}}

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)
	if err == nil && len(result.Candidates) > 0 && len(result.Candidates[0].Content.Parts) > 0 {
		c.JSON(http.StatusOK, gin.H{"draft": result.Candidates[0].Content.Parts[0].Text})
		return
	}

	c.JSON(http.StatusOK, gin.H{"draft": "Thanks for reaching out! I'd love to learn more details about this opening."})
}

// GetAvailableConnections fetches users you follow or connect with who don't have an active chat thread yet.
func GetAvailableConnections(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	query := `
       SELECT u.id, u.full_name, COALESCE(up.headline, 'Professional Member'), 'from-blue-500 to-cyan-500' AS avatar_gradient
       FROM users u
       LEFT JOIN user_profiles up ON u.id = up.user_id
       WHERE u.id != $1 
       AND EXISTS (
           SELECT 1 FROM connections WHERE 
           (requester_id = $1 AND recipient_id = u.id) OR 
           (requester_id = u.id AND recipient_id = $1)
       )
       AND NOT EXISTS (
           SELECT 1 FROM conversations c WHERE 
           (c.recruiter_id = $1 AND c.seeker_id = u.id) OR 
           (c.recruiter_id = u.id AND c.seeker_id = $1)
       )
       ORDER BY u.full_name ASC
    `

	rows, err := config.DB.Query(context.Background(), query, userIDStr)
	if err != nil {
		fmt.Printf("[MESSAGES DB ERROR] Failed to fetch follow connections: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load network connections"})
		return
	}
	defer rows.Close()

	type NetworkUser struct {
		ID             string `json:"id"`
		Name           string `json:"name"`
		Role           string `json:"role"`
		AvatarGradient string `json:"avatarGradient"`
	}

	var connections []NetworkUser
	for rows.Next() {
		var nu NetworkUser
		if err := rows.Scan(&nu.ID, &nu.Name, &nu.Role, &nu.AvatarGradient); err == nil {
			connections = append(connections, nu)
		}
	}

	if connections == nil {
		connections = []NetworkUser{}
	}
	c.JSON(http.StatusOK, connections)
}

// StartNewConversation initializes an empty conversation frame between a user and a connection
func StartNewConversation(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	var input struct {
		TargetUserID string `json:"targetUserId" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Target user identity required"})
		return
	}

	ctx := context.Background()
	var existingID string
	checkQuery := `SELECT id FROM conversations WHERE (recruiter_id=$1 AND seeker_id=$2) OR (recruiter_id=$2 AND seeker_id=$1)`
	err := config.DB.QueryRow(ctx, checkQuery, userIDStr, input.TargetUserID).Scan(&existingID)

	if err == nil {
		c.JSON(http.StatusOK, gin.H{"conversationId": existingID})
		return
	}

	var newConvoID string
	insertQuery := `
        INSERT INTO conversations (seeker_id, recruiter_id, is_ai_chat, status, job_title, job_location, job_salary) 
        VALUES ($1, $2, FALSE, 'Discussions', 'General Networking', 'Remote', 'N/A') 
        RETURNING id`

	err = config.DB.QueryRow(ctx, insertQuery, userIDStr, input.TargetUserID).Scan(&newConvoID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to initialize conversational tunnel"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"conversationId": newConvoID})
}

// GetMessageableApplicants fetches users who applied to jobs posted by this recruiter
func GetMessageableApplicants(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	query := `
       SELECT DISTINCT u.id, u.full_name, COALESCE(j.title, 'Candidate'), 'from-emerald-500 to-teal-500' AS avatar_gradient
       FROM job_applications a
       JOIN jobs j ON a.job_id = j.id
       JOIN users u ON a.user_id = u.id
       WHERE j.recruiter_id = $1
       AND u.id != $1
       AND NOT EXISTS (
           SELECT 1 FROM conversations c WHERE 
           (c.recruiter_id = $1 AND c.seeker_id = u.id) OR 
           (c.recruiter_id = u.id AND c.seeker_id = $1)
       )
       LIMIT 50
    `

	rows, err := config.DB.Query(context.Background(), query, userIDStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load applicants"})
		return
	}
	defer rows.Close()

	type NetworkUser struct {
		ID             string `json:"id"`
		Name           string `json:"name"`
		Role           string `json:"role"`
		AvatarGradient string `json:"avatarGradient"`
	}

	var applicants []NetworkUser
	for rows.Next() {
		var au NetworkUser
		if err := rows.Scan(&au.ID, &au.Name, &au.Role, &au.AvatarGradient); err == nil {
			applicants = append(applicants, au)
		}
	}

	if applicants == nil {
		applicants = []NetworkUser{}
	}
	c.JSON(http.StatusOK, applicants)
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
