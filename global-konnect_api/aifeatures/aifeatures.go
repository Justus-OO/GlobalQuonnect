package aifeatures

import (
	"archive/zip"
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"google.golang.org/genai"
)

// AITaskRequest defines the incoming payload from the frontend
type AITaskRequest struct {
	TaskType string `json:"taskType" binding:"required"` // e.g., "cover_letter", "resume_review"
	Prompt   string `json:"prompt" binding:"required"`
}

// GenerateAIContent handles gated AI requests
func GenerateAIContent(c *gin.Context) {
	userIDContext, exists := c.Get("userID")
	if !exists || userIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userIDStr := fmt.Sprintf("%v", userIDContext)
	ctx := context.Background()

	var req AITaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
		return
	}

	// ========================================================================
	// 1. SUBSCRIPTION & CREDIT GATE
	// ========================================================================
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
		err := config.DB.QueryRow(ctx, "UPDATE users SET credits = credits - 1 WHERE id = $1 AND credits > 0 RETURNING credits", userIDStr).Scan(&creditsRemaining)
		if err != nil {
			c.JSON(http.StatusPaymentRequired, gin.H{"error": "Failed to process AI credit."})
			return
		}
	}
	// ========================================================================

	// 2. Initialize AI Client
	client, err := genai.NewClient(ctx, nil)
	if err != nil {
		// IMPORTANT: Refund the credit if the AI engine is offline
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "AI Engine is currently offline."})
		return
	}

	// 3. System Instructions based on Task Type
	systemPrompt := "You are a professional AI assistant."
	if req.TaskType == "cover_letter" {
		systemPrompt = "You are an expert technical recruiter writing a concise, impactful cover letter."
	} else if req.TaskType == "resume_review" {
		systemPrompt = "You are an ATS parser and career coach. Review the following details and provide constructive feedback."
	}

	fullPrompt := fmt.Sprintf("%s\n\nUser Request: %s", systemPrompt, req.Prompt)

	configObj := &genai.GenerateContentConfig{
		Temperature: genai.Ptr[float32](0.7),
	}

	contents := []*genai.Content{{
		Parts: []*genai.Part{{Text: fullPrompt}},
	}}

	// 4. Generate Content
	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, configObj)
	if err != nil || len(result.Candidates) == 0 {
		// Refund credit if generation fails
		refundCredit(ctx, userIDStr, activeSubscriber)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate AI content."})
		return
	}

	generatedText := result.Candidates[0].Content.Parts[0].Text

	// 5. Log the AI Usage
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        "AI_GENERATION",
			Status:      notifications.ActivityStatusSuccess,
			Description: fmt.Sprintf("Utilized AI engine for task: %s", req.TaskType),
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	// 6. Return Response
	c.JSON(http.StatusOK, gin.H{
		"success":          true,
		"taskType":         req.TaskType,
		"result":           generatedText,
		"creditsRemaining": creditsRemaining,
	})
}

// Helper to refund credit if the AI fails after deduction
func refundCredit(ctx context.Context, userID string, isSubscriber bool) {
	if !isSubscriber {
		_, _ = config.DB.Exec(ctx, "UPDATE users SET credits = credits + 1 WHERE id = $1", userID)
	}
}

func ExtractDocumentText(c *gin.Context) {
	// 1. Get the uploaded file
	fileHeader, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No document provided"})
		return
	}

	file, err := fileHeader.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to open document"})
		return
	}
	defer file.Close()

	fileBytes, err := io.ReadAll(file)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read document"})
		return
	}

	fileName := strings.ToLower(fileHeader.Filename)
	var extractedText string

	// ========================================================================
	// 2. ROUTE BY FILE TYPE
	// ========================================================================

	if strings.HasSuffix(fileName, ".txt") || strings.HasSuffix(fileName, ".md") || strings.HasSuffix(fileName, ".csv") {
		// A. RAW TEXT: Just convert bytes to string
		extractedText = string(fileBytes)

	} else if strings.HasSuffix(fileName, ".docx") {
		// B. NATIVE DOCX EXTRACTION (Zero-Dependency)
		extractedText, err = extractTextFromDocx(fileBytes)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read DOCX formatting"})
			return
		}

	} else if strings.HasSuffix(fileName, ".pdf") {
		// C. AI PDF EXTRACTION (Preserves spatial layout & formatting)
		extractedText, err = extractTextFromPDFViaGemini(fileBytes)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "AI failed to parse PDF document"})
			return
		}

	} else {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unsupported file format. Please upload PDF, DOCX, or TXT."})
		return
	}

	// 3. Return the exact formatted text
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"text":    strings.TrimSpace(extractedText),
	})
}

// ============================================================================
// HELPER: ZERO-DEPENDENCY DOCX PARSER
// ============================================================================
// DOCX files are just ZIP archives containing an XML file named "word/document.xml"
func extractTextFromDocx(fileBytes []byte) (string, error) {
	reader, err := zip.NewReader(bytes.NewReader(fileBytes), int64(len(fileBytes)))
	if err != nil {
		return "", err
	}

	var xmlContent []byte
	for _, f := range reader.File {
		if f.Name == "word/document.xml" {
			rc, err := f.Open()
			if err != nil {
				return "", err
			}
			xmlContent, _ = io.ReadAll(rc)
			rc.Close()
			break
		}
	}

	if len(xmlContent) == 0 {
		return "", fmt.Errorf("could not find document data in docx")
	}

	// Convert <w:p> (paragraphs) to newlines, then strip all other XML tags
	xmlStr := string(xmlContent)
	xmlStr = strings.ReplaceAll(xmlStr, "</w:p>", "\n\n") // Double newline for paragraph breaks
	xmlStr = strings.ReplaceAll(xmlStr, "<w:tab/>", "\t") // Preserve tabs

	var textBuilder strings.Builder
	inTag := false
	for _, runeValue := range xmlStr {
		if runeValue == '<' {
			inTag = true
			continue
		}
		if runeValue == '>' {
			inTag = false
			continue
		}
		if !inTag {
			textBuilder.WriteRune(runeValue)
		}
	}

	return textBuilder.String(), nil
}

// ============================================================================
// HELPER: AI PDF PARSER
// ============================================================================
func extractTextFromPDFViaGemini(fileBytes []byte) (string, error) {
	ctx := context.Background()
	apiKey := config.Get("GEMINI_API_KEY", "")
	client, err := genai.NewClient(ctx, &genai.ClientConfig{APIKey: apiKey})
	if err != nil {
		return "", err
	}

	prompt := `You are an elite document parser. Your ONLY job is to extract the text from the provided document.
CRITICAL INSTRUCTIONS:
1. Preserve all paragraphs, lists, and structural spacing exactly as they appear.
2. DO NOT summarize the document.
3. DO NOT add conversational filler like "Here is the text" or "Sure!".
4. Output ONLY the raw extracted text.`

	contents := []*genai.Content{{
		Parts: []*genai.Part{
			{Text: prompt},
			{InlineData: &genai.Blob{MIMEType: "application/pdf", Data: fileBytes}},
		},
	}}

	result, err := client.Models.GenerateContent(ctx, "gemini-2.5-flash", contents, nil)
	if err != nil || len(result.Candidates) == 0 {
		return "", fmt.Errorf("gemini parsing failed")
	}

	extractedText := result.Candidates[0].Content.Parts[0].Text

	// Strip any markdown code blocks Gemini might wrap the text in
	extractedText = strings.TrimPrefix(extractedText, "```text\n")
	extractedText = strings.TrimPrefix(extractedText, "```\n")
	extractedText = strings.TrimSuffix(extractedText, "\n```")

	return extractedText, nil
}
