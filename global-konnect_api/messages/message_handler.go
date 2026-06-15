package messages

import (
	"context"
	"errors"
	"fmt"
	"global-konnect-api/config"
	"net/http"

	"github.com/gin-gonic/gin"
	"google.golang.org/genai"
)

// 1. Fetch the Left Pane (Thread List)
func GetConversations(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)

	query := `
       SELECT 
          c.id, 
          COALESCE(u.full_name, 'GlobalKonnect AI'), 
          COALESCE(p.headline, 'Application Assistant'), 
          COALESCE(p.experience->0->>'company', 'System') AS company,
          COALESCE((SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY created_at DESC LIMIT 1), 'No messages yet') AS last_message,
          COALESCE((SELECT TO_CHAR(created_at, 'HH12:MI AM') FROM messages m WHERE m.conversation_id = c.id ORDER BY created_at DESC LIMIT 1), '') AS last_time,
          (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND (m.sender_id != $1 OR m.sender_id IS NULL) AND m.is_read = FALSE) AS unread_count,
          COALESCE(c.job_title, ''), COALESCE(c.job_salary, ''), COALESCE(c.job_location, ''), 
          COALESCE(c.status, ''), COALESCE(c.next_step, ''), c.is_ai_chat
       FROM conversations c
       LEFT JOIN users u ON (u.id = c.recruiter_id OR u.id = c.seeker_id) AND u.id != $1
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE c.recruiter_id = $1 OR c.seeker_id = $1
       ORDER BY last_time DESC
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

// 2. Fetch the Middle Pane (Message History)
func GetChatHistory(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	conversationID := c.Param("id")

	_, err := config.DB.Exec(context.Background(),
		"UPDATE messages SET is_read = TRUE WHERE conversation_id = $1 AND (sender_id != $2 OR sender_id IS NULL) AND is_read = FALSE",
		conversationID, userIDStr)
	if err != nil {
		fmt.Printf("[MESSAGES DB ERROR] Failed to mark read: %v\n", err)
	}

	query := `
       SELECT id, COALESCE(sender_id::text, 'SYSTEM'), content, TO_CHAR(created_at, 'Mon DD, HH12:MI AM'), is_read 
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

		err := rows.Scan(&msg.ID, &dbSenderID, &msg.Text, &msg.Time, &isRead)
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
		messages = append(messages, msg)
	}

	if messages == nil {
		messages = []Message{}
	}
	c.JSON(http.StatusOK, messages)
}

// 3. Send Message & Trigger AI Chatbot Response
func SendMessage(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	conversationID := c.Param("id")

	var input struct {
		Text string `json:"text" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, err)
		return
	}

	var newMessageID, timestamp string
	var isAIChat bool

	// 1. Check if this is an AI conversation
	err := config.DB.QueryRow(context.Background(), "SELECT is_ai_chat FROM conversations WHERE id = $1", conversationID).Scan(&isAIChat)
	if err != nil {
		fmt.Printf("[MESSAGES DB ERROR] Failed to check chat type: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to send message"))
		return
	}

	// 2. Insert User's Message
	query := `INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3) RETURNING id, TO_CHAR(created_at, 'Mon DD, HH12:MI AM')`
	err = config.DB.QueryRow(context.Background(), query, conversationID, userIDStr, input.Text).Scan(&newMessageID, &timestamp)
	if err != nil {
		fmt.Printf("[MESSAGES DB ERROR] Insert failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to send message"))
		return
	}

	// 3. If it's an AI chat, trigger the Bot Response securely
	if isAIChat {
		go triggerAIBotResponse(conversationID, userIDStr, input.Text) // Runs asynchronously
	}

	c.JSON(http.StatusOK, Message{
		ID:     newMessageID,
		Sender: "me",
		Text:   input.Text,
		Time:   timestamp,
		Status: "delivered",
	})
}

// 4. Background AI Bot Reply Engine (Upgraded to true LLM capabilities via Google Gen AI SDK)
func triggerAIBotResponse(conversationID string, userID string, userMessage string) {
	ctx := context.Background()

	// 1. Fetch user context profiles to give the AI agent a deep data layer
	var name, headline, about, skills string
	err := config.DB.QueryRow(ctx, `
		SELECT u.full_name, COALESCE(p.headline, ''), COALESCE(p.about, ''), COALESCE(p.skills::text, '[]')
		FROM users u
		LEFT JOIN user_profiles p ON u.id = p.user_id
		WHERE u.id = $1
	`, userID).Scan(&name, &headline, &about, &skills)
	if err != nil {
		fmt.Printf("[AI ENGINE DB ERROR] Failed to fetch context profile for agent: %v\n", err)
		return
	}

	// 2. Extract conversational block context for context-aware long conversations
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
			rows.Scan(&dbSender, &content)
			if dbSender == userID {
				chatContextHistory += "User: " + content + "\n"
			} else {
				chatContextHistory += "AI Assistant: " + content + "\n"
			}
		}
	}

	// 3. Initialize the Google Gen AI Client SDK
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		fmt.Printf("[AI SDK ERROR] Failed to spin up client: %v\n", err)
		return
	}

	// 4. Dynamic Agent Directives and System Persona
	systemInstructions := fmt.Sprintf(`You are GlobalKonnect AI, an elite career-sourcing companion and application assistant.
You are talking to %s, whose role/headline is: "%s".
User Profile Summary/Bio: "%s".
User Core Technical Competencies: %s.

Operational Instructions:
- Act as an autonomous, high-intelligence agent.
- If the user explicitly asks you to write, generate, or optimize a cover letter, do so immediately using their background data. Tailor it beautifully to whatever company or role they specify (or make it a top-tier generic template matching their profile).
- For regular message flow, keep your answers engaging, clean, clear, and perfectly precise. Speak like a supportive tech-industry peer, never robotic or overly verbose.`, name, headline, about, skills)

	payloadText := fmt.Sprintf("%s\n\nConversational Memory:\n%s\nCurrent inbound request: %s\n\nResponse:", systemInstructions, chatContextHistory, userMessage)

	contents := []*genai.Content{{
		Parts: []*genai.Part{{
			Text: payloadText,
		}},
	}}

	// 5. Query the production Gemini model
	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)
	if err != nil {
		fmt.Printf("[AI SDK INFERENCE ENGINE FAULT] %v\n", err)
		return
	}

	// 6. Extract inference content safely
	var generatedResponse string
	if len(result.Candidates) > 0 && len(result.Candidates[0].Content.Parts) > 0 {
		generatedResponse = result.Candidates[0].Content.Parts[0].Text
	} else {
		generatedResponse = "I experienced a brief cognitive interruption. Could you please rephrase that?"
	}

	// 7. Write AI message back into the database thread
	_, err = config.DB.Exec(ctx,
		"INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, NULL, $2)",
		conversationID, generatedResponse)
	if err != nil {
		fmt.Printf("[AI AGENT DISPATCH FAULT] Could not write message: %v\n", err)
	}
}

// 5. Get Dynamic AI Draft Suggestion
func GetAIDraft(c *gin.Context) {
	ctx := context.Background()
	conversationID := c.Param("id")

	// Pull the last message in this specific stream to contextually draft a recommendation response
	var lastMessage string
	err := config.DB.QueryRow(ctx, `
		SELECT content FROM messages 
		WHERE conversation_id = $1 
		ORDER BY created_at DESC LIMIT 1
	`, conversationID).Scan(&lastMessage)

	// Fallback to static clean block if no previous conversation context data exists
	if err != nil {
		c.JSON(http.StatusOK, gin.H{"draft": "Yes, I would be very interested in exploring this role further. Let's connect!"})
		return
	}

	client, err := genai.NewClient(ctx, nil)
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
