package settings

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

// ============================================================================
// DATA STRUCTURES
// ============================================================================

type PasswordUpdateRequest struct {
	CurrentPassword string `json:"currentPassword" binding:"required"`
	NewPassword     string `json:"newPassword" binding:"required,min=8"`
}

type AIDiscoveryPrefs struct {
	MinMatchScore int    `json:"minMatchScore"`
	TaxBracket    int    `json:"taxBracket"`
	Currency      string `json:"currency"`
	AITone        string `json:"aiTone"`
}

type PrivacyPrefs struct {
	IsPublic      bool `json:"isPublic"`
	AnonymousMode bool `json:"anonymousMode"`
}

type ActiveSession struct {
	ID         string `json:"id"`
	Device     string `json:"device"`
	Browser    string `json:"browser"`
	Location   string `json:"location"`
	IP         string `json:"ip"`
	LastActive string `json:"lastActive"`
	IsCurrent  bool   `json:"isCurrent"`
}

type Integration struct {
	Provider      string `json:"provider"`
	ProviderEmail string `json:"providerEmail"`
	ConnectedAt   string `json:"connectedAt"`
}

func GetUserSettings(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	ctx := context.Background()

	// Initialize response containers
	var aiPrefs AIDiscoveryPrefs
	var privacyPrefs PrivacyPrefs

	// Use COALESCE to guarantee we never try to scan a NULL value into a basic Go type
	err := config.DB.QueryRow(ctx, `
       SELECT 
           COALESCE(min_match_score, 70), 
           COALESCE(tax_bracket, 30), 
           COALESCE(currency, 'USD ($)'), 
           COALESCE(ai_tone, 'Professional'), 
           COALESCE(is_public, true), 
           COALESCE(anonymous_mode, false) 
       FROM user_settings WHERE user_id = $1`, userIDStr).Scan(
		&aiPrefs.MinMatchScore, &aiPrefs.TaxBracket, &aiPrefs.Currency, &aiPrefs.AITone,
		&privacyPrefs.IsPublic, &privacyPrefs.AnonymousMode,
	)

	if err != nil {
		// This string check covers BOTH database/sql and pgx drivers safely
		if err == sql.ErrNoRows || strings.Contains(err.Error(), "no rows in result set") {
			// Provide defaults if table row doesn't exist yet
			aiPrefs = AIDiscoveryPrefs{
				MinMatchScore: config.GetInt("DEFAULT_MIN_MATCH_SCORE", 70),
				TaxBracket:    config.GetInt("DEFAULT_TAX_BRACKET", 30),
				Currency:      config.Get("DEFAULT_CURRENCY", "USD ($)"),
				AITone:        config.Get("DEFAULT_AI_TONE", "Professional"),
			}
			privacyPrefs = PrivacyPrefs{IsPublic: true, AnonymousMode: false}
		} else {
			// PRINT THE ACTUAL ERROR to the terminal so you can fix it
			slog.Error("Failed to fetch user settings", "error", err, "userID", userIDStr)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load settings"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"ai_discovery": aiPrefs,
		"privacy":      privacyPrefs,
	})
}
func UpdatePassword(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	ctx := context.Background()

	var req PasswordUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid password format. Must be at least 8 characters."})
		return
	}

	// 1. Fetch current hashed password
	var currentHash string
	err := config.DB.QueryRow(ctx, "SELECT password_hash FROM users WHERE id = $1", userIDStr).Scan(&currentHash)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify account"})
		return
	}

	// 2. Compare current password
	if err := bcrypt.CompareHashAndPassword([]byte(currentHash), []byte(req.CurrentPassword)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Incorrect current password."})
		return
	}

	// 3. Hash new password
	newHash, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to secure new password"})
		return
	}

	// 4. Update DB
	_, err = config.DB.Exec(ctx, "UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", string(newHash), userIDStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update password"})
		return
	}

	// 5. Log Security Event
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        "SECURITY_ALERT",
			Status:      notifications.ActivityStatusSuccess,
			Description: "Password changed successfully.",
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Password updated successfully."})
}

// ============================================================================
// 3. SECURITY: ACTIVE SESSIONS
// ============================================================================

func GetActiveSessions(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	ctx := context.Background()

	rows, err := config.DB.Query(ctx, `
		SELECT id, device, browser, location, ip_address, TO_CHAR(last_active, 'Mon DD, HH12:MI AM'), is_current 
		FROM user_sessions WHERE user_id = $1 ORDER BY last_active DESC`, userIDStr)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load sessions"})
		return
	}
	defer rows.Close()

	var sessions []ActiveSession
	for rows.Next() {
		var s ActiveSession
		if err := rows.Scan(&s.ID, &s.Device, &s.Browser, &s.Location, &s.IP, &s.LastActive, &s.IsCurrent); err == nil {
			sessions = append(sessions, s)
		}
	}

	if sessions == nil {
		sessions = []ActiveSession{}
	}
	c.JSON(http.StatusOK, sessions)
}

func RevokeSession(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	sessionID := c.Param("id")

	res, err := config.DB.Exec(context.Background(), "DELETE FROM user_sessions WHERE id = $1 AND user_id = $2", sessionID, userIDStr)
	if err != nil || res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found or already revoked"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Session revoked. Device logged out."})
}

// ============================================================================
// 4. AI & DISCOVERY PREFERENCES
// ============================================================================

func UpdateAIDiscoverySettings(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	ctx := context.Background()

	var req AIDiscoveryPrefs
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	query := `
		INSERT INTO user_settings (user_id, min_match_score, tax_bracket, currency, ai_tone)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (user_id) DO UPDATE SET
			min_match_score = EXCLUDED.min_match_score,
			tax_bracket = EXCLUDED.tax_bracket,
			currency = EXCLUDED.currency,
			ai_tone = EXCLUDED.ai_tone,
			updated_at = NOW()
	`

	_, err := config.DB.Exec(ctx, query, userIDStr, req.MinMatchScore, req.TaxBracket, req.Currency, req.AITone)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save AI preferences"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Discovery settings updated."})
}

// ============================================================================
// 5. PRIVACY PREFERENCES
// ============================================================================

func UpdatePrivacySettings(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	ctx := context.Background()

	var req PrivacyPrefs
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	query := `
		INSERT INTO user_settings (user_id, is_public, anonymous_mode)
		VALUES ($1, $2, $3)
		ON CONFLICT (user_id) DO UPDATE SET
			is_public = EXCLUDED.is_public,
			anonymous_mode = EXCLUDED.anonymous_mode,
			updated_at = NOW()
	`

	_, err := config.DB.Exec(ctx, query, userIDStr, req.IsPublic, req.AnonymousMode)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update privacy settings"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Privacy rules applied."})
}

func GetIntegrations(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))

	rows, err := config.DB.Query(context.Background(), `
		SELECT provider, provider_email, TO_CHAR(connected_at, 'Mon DD, YYYY') 
		FROM user_integrations WHERE user_id = $1`, userIDStr)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load integrations"})
		return
	}
	defer rows.Close()

	var integrations []Integration
	for rows.Next() {
		var i Integration
		if err := rows.Scan(&i.Provider, &i.ProviderEmail, &i.ConnectedAt); err == nil {
			integrations = append(integrations, i)
		}
	}

	if integrations == nil {
		integrations = []Integration{}
	}
	c.JSON(http.StatusOK, integrations)
}

func DisconnectIntegration(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	provider := c.Param("provider") // e.g., "google", "linkedin"

	_, err := config.DB.Exec(context.Background(), "DELETE FROM user_integrations WHERE user_id = $1 AND provider = $2", userIDStr, provider)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to disconnect account"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": fmt.Sprintf("%s disconnected successfully.", provider)})
}

// ============================================================================

func ExportPersonalData(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	ctx := context.Background()

	// Master Archive Struct
	type DataArchive struct {
		GeneratedAt string                 `json:"generated_at"`
		Account     map[string]interface{} `json:"account_details"`
		Profile     map[string]interface{} `json:"profile_data"`
		Settings    map[string]interface{} `json:"settings"`
	}

	// FIX: Changed time.RFC33String to time.RFC3339
	archive := DataArchive{GeneratedAt: time.Now().UTC().Format(time.RFC3339)}

	// Fetch Account
	var email, name, role string
	_ = config.DB.QueryRow(ctx, "SELECT email, full_name, role FROM users WHERE id = $1", userIDStr).Scan(&email, &name, &role)
	archive.Account = map[string]interface{}{"id": userIDStr, "email": email, "name": name, "role": role}

	// Fetch Settings
	var minScore, tax int
	var curr, tone string
	var pub, anon bool
	_ = config.DB.QueryRow(ctx, "SELECT min_match_score, tax_bracket, currency, ai_tone, is_public, anonymous_mode FROM user_settings WHERE user_id = $1", userIDStr).Scan(
		&minScore, &tax, &curr, &tone, &pub, &anon,
	)
	archive.Settings = map[string]interface{}{
		"ai_preferences": map[string]interface{}{"min_match": minScore, "tax_bracket": tax, "currency": curr, "ai_tone": tone},
		"privacy":        map[string]interface{}{"is_public": pub, "anonymous_mode": anon},
	}

	// Dump JSON and Force Download
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=GlobalKonnect_DataExport_%s.json", userIDStr))
	c.Header("Content-Type", "application/json")
	c.JSON(http.StatusOK, archive)
}

func DeleteAccount(c *gin.Context) {
	userIDStr := fmt.Sprintf("%v", c.MustGet("userID"))
	ctx := context.Background()

	// In a real app, you might soft delete: UPDATE users SET is_active = false WHERE id = $1
	// Here, we execute a hard delete. The ON DELETE CASCADE in the schema will wipe profiles, settings, sessions, etc.
	_, err := config.DB.Exec(ctx, "DELETE FROM users WHERE id = $1", userIDStr)

	if err != nil {
		fmt.Printf("[DANGER] Failed to delete user %s: %v\n", userIDStr, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete account. Please contact support."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Account and all associated data permanently deleted."})
}
