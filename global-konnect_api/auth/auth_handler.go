package auth

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"os"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/mailer"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"google.golang.org/api/idtoken"
)

// Helper: Generate Secure Random 6-Digit Code
func generateVerificationCode() string {
	max := big.NewInt(1000000)
	n, err := rand.Int(rand.Reader, max)
	if err != nil {
		return "123456" // Fallback fallback, though rand.Int rarely fails
	}
	return fmt.Sprintf("%06d", n.Int64())
}

// Helper: Generate Secure Random Reset Token
func generateResetToken() string {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return ""
	}
	return hex.EncodeToString(bytes)
}

func GenerateJWT(userID string, companyID *string, role string) (string, error) {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		return "", errors.New("JWT_SECRET is not configured")
	}

	claims := jwt.MapClaims{
		"sub":  userID,
		"role": role,
		"exp":  time.Now().Add(time.Hour * 72).Unix(),
		"iat":  time.Now().Unix(),
	}

	if companyID != nil {
		claims["company_id"] = *companyID
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(secret))
}

func BootstrapUserAccountState(ctx context.Context, userID uuid.UUID, role string, companyID *string) error {
	if err := bootstrapUserProfile(ctx, userID, role, companyID); err != nil {
		return err
	}
	if err := bootstrapUserSettings(ctx, userID); err != nil {
		return err
	}
	return nil
}

func bootstrapUserProfile(ctx context.Context, userID uuid.UUID, role string, companyID *string) error {
	currentCompany := config.Get("DEFAULT_PROFILE_COMPANY", "Independent")
	companyName, companyLocation, companyIndustry := "", "", ""

	if companyID != nil {
		if err := config.DB.QueryRow(ctx, `SELECT name, industry, location FROM companies WHERE id = $1`, *companyID).Scan(&companyName, &companyIndustry, &companyLocation); err == nil && role == "recruiter" {
			currentCompany = companyName
		}
	}

	if role == "recruiter" && companyName != "" {
		currentCompany = companyName
	}

	_, err := config.DB.Exec(ctx, `
		INSERT INTO user_profiles (user_id, current_company, company_name, company_location, company_industry)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (user_id) DO NOTHING
	`, userID, currentCompany, companyName, companyLocation, companyIndustry)
	if err != nil {
		return fmt.Errorf("failed to initialize profile row: %w", err)
	}

	return nil
}

func bootstrapUserSettings(ctx context.Context, userID uuid.UUID) error {
	_, err := config.DB.Exec(ctx, `
		INSERT INTO user_settings (user_id, min_match_score, tax_bracket, currency, ai_tone, is_public, anonymous_mode)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		ON CONFLICT (user_id) DO NOTHING
	`, userID,
		config.GetInt("DEFAULT_MIN_MATCH_SCORE", 70),
		config.GetInt("DEFAULT_TAX_BRACKET", 30),
		config.Get("DEFAULT_CURRENCY", "USD ($)"),
		config.Get("DEFAULT_AI_TONE", "Professional"),
		config.GetBool("DEFAULT_IS_PUBLIC", true),
		config.GetBool("DEFAULT_ANONYMOUS_MODE", false),
	)
	if err != nil {
		return fmt.Errorf("failed to initialize settings row: %w", err)
	}

	return nil
}

// 1a. Standard Seeker Registration
func RegisterSeeker(c *gin.Context) {
	var input struct {
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required,min=6"`
		FullName string `json:"full_name" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid input parameters"})
		return
	}

	hashed, _ := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	hashString := string(hashed)

	// Generate a 6-digit verification code valid for 24 hours
	verificationCode := generateVerificationCode()
	expiryTime := time.Now().Add(24 * time.Hour)

	var newUserID string
	err := config.DB.QueryRow(context.Background(),
		`INSERT INTO users (email, password_hash, full_name, role, provider, email_verification_code, email_verification_expires, is_email_verified) 
        VALUES ($1, $2, $3, 'seeker', 'local', $4, $5, false) RETURNING id`,
		input.Email, &hashString, input.FullName, verificationCode, expiryTime,
	).Scan(&newUserID)

	if err != nil {
		fmt.Printf("[DB ERROR - RegisterSeeker]: %v\n", err)
		c.AbortWithStatusJSON(http.StatusConflict, gin.H{"error": "Email already exists or registration failed."})
		return
	}

	// Initialize notification preferences and default profile/settings rows for new user
	userID, _ := uuid.Parse(newUserID)
	if err := notifications.InitializeUserNotificationPreferences(context.Background(), userID); err != nil {
		fmt.Printf("[Notification Error] Failed to initialize preferences for user %s: %v\n", newUserID, err)
		// Don't fail registration if notification preferences fail to initialize
	}
	if err := BootstrapUserAccountState(context.Background(), userID, "seeker", nil); err != nil {
		fmt.Printf("[Bootstrap Error] Failed to initialize profile/settings for user %s: %v\n", newUserID, err)
	}

	// Async Email Verification Dispatch
	go func(userEmail, userName, code string) {
		templateData := map[string]interface{}{
			"FullName":         userName,
			"Email":            userEmail,
			"VerificationCode": code,
		}
		err := mailer.SendTemplateEmail([]string{userEmail}, "verify_email", templateData)
		if err != nil {
			fmt.Printf("[Mailer Error] Failed to send verification email to %s: %v\n", userEmail, err)
		}
	}(input.Email, input.FullName, verificationCode)

	c.JSON(http.StatusCreated, gin.H{
		"message": "Seeker registered. Please check your email for the verification code.",
		"user_id": newUserID,
	})
}

// 1b. Recruiter & Company Workspace Registration
func RegisterRecruiter(c *gin.Context) {
	var input struct {
		Email       string `json:"email" binding:"required,email"`
		Password    string `json:"password" binding:"required,min=6"`
		FullName    string `json:"full_name" binding:"required"`
		CompanyName string `json:"company_name" binding:"required"`
		Industry    string `json:"industry"`
		CompanySize string `json:"company_size"`
		Location    string `json:"location"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Invalid company or user parameters"})
		return
	}

	hashed, _ := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	hashString := string(hashed)

	verificationCode := generateVerificationCode()
	expiryTime := time.Now().Add(24 * time.Hour)

	ctx := context.Background()

	// Start a Database Transaction (If company creation fails, user creation aborts, and vice versa)
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to initialize workspace creation."})
		return
	}
	defer tx.Rollback(ctx)

	// 1. Create the Company first
	var newCompanyID string
	companyQuery := `INSERT INTO companies (name, industry, size, location) VALUES ($1, $2, $3, $4) RETURNING id`
	err = tx.QueryRow(ctx, companyQuery, input.CompanyName, input.Industry, input.CompanySize, input.Location).Scan(&newCompanyID)

	if err != nil {
		fmt.Printf("[DB ERROR - Company Creation]: %v\n", err)
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to register company workspace."})
		return
	}

	// 2. Create the Recruiter linked to the new Company ID
	var newUserID string
	userQuery := `
        INSERT INTO users (email, password_hash, full_name, role, provider, company_id, email_verification_code, email_verification_expires, is_email_verified) 
        VALUES ($1, $2, $3, 'recruiter', 'local', $4, $5, $6, false) RETURNING id`

	err = tx.QueryRow(ctx, userQuery, input.Email, &hashString, input.FullName, newCompanyID, verificationCode, expiryTime).Scan(&newUserID)

	if err != nil {
		fmt.Printf("[DB ERROR - Recruiter Creation]: %v\n", err)
		c.AbortWithStatusJSON(http.StatusConflict, gin.H{"error": "Email already exists or registration failed."})
		return
	}

	// Commit the transaction to save both records
	if err = tx.Commit(ctx); err != nil {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Failed to finalize account."})
		return
	}

	// Initialize notification preferences and default profile/settings rows for new recruiter
	userID, _ := uuid.Parse(newUserID)
	if err := notifications.InitializeUserNotificationPreferences(context.Background(), userID); err != nil {
		fmt.Printf("[Notification Error] Failed to initialize preferences for recruiter %s: %v\n", newUserID, err)
		// Don't fail registration if notification preferences fail to initialize
	}
	if err := BootstrapUserAccountState(context.Background(), userID, "recruiter", &newCompanyID); err != nil {
		fmt.Printf("[Bootstrap Error] Failed to initialize profile/settings for recruiter %s: %v\n", newUserID, err)
	}

	// Async Email Verification Dispatch
	go func(userEmail, userName, code string) {
		templateData := map[string]interface{}{
			"FullName":         userName,
			"Email":            userEmail,
			"VerificationCode": code,
		}
		err := mailer.SendTemplateEmail([]string{userEmail}, "verify_email", templateData)
		if err != nil {
			fmt.Printf("[Mailer Error] Failed to send verification email to %s: %v\n", userEmail, err)
		}
	}(input.Email, input.FullName, verificationCode)

	c.JSON(http.StatusCreated, gin.H{
		"message":    "Workspace created. Please check your email for the verification code.",
		"user_id":    newUserID,
		"company_id": newCompanyID,
	})
}

// 2. Google Sign-In / Sign-Up
func GoogleAuth(c *gin.Context) {
	var input struct {
		Credential string `json:"credential" binding:"required"`
		Role       string `json:"role"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("Missing Google credential"))
		return
	}

	googleClientID := os.Getenv("GOOGLE_CLIENT_ID")
	payload, err := idtoken.Validate(context.Background(), input.Credential, googleClientID)
	if err != nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Invalid Google token"))
		return
	}

	email := payload.Claims["email"].(string)
	name := payload.Claims["name"].(string)
	googleID := payload.Claims["sub"].(string)
	picture := payload.Claims["picture"].(string)

	var user User
	var companyID *string

	err = config.DB.QueryRow(context.Background(),
		"SELECT id, role, provider, company_id FROM users WHERE email = $1", email,
	).Scan(&user.ID, &user.Role, &user.Provider, &companyID)

	if err != nil {
		if input.Role == "" {
			c.AbortWithError(http.StatusBadRequest, errors.New("Role is required for new Google signups"))
			return
		}

		err = config.DB.QueryRow(context.Background(),
			`INSERT INTO users (email, full_name, role, provider, provider_id, profile_picture, is_email_verified) 
           VALUES ($1, $2, $3, 'google', $4, $5, true) RETURNING id`, // Google accounts are auto-verified
			email, name, input.Role, googleID, picture,
		).Scan(&user.ID)

		if err != nil {
			c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to create user"))
			return
		}
		user.Role = input.Role
		if err := BootstrapUserAccountState(context.Background(), user.ID, user.Role, nil); err != nil {
			fmt.Printf("[Bootstrap Error] Failed to initialize profile/settings for Google signup user %s: %v\n", user.ID, err)
		}

		// --- Send Welcome Email for Google Signups ---
		go func(userEmail, userName string) {
			templateData := map[string]interface{}{
				"FullName": userName,
				"Email":    userEmail,
			}
			mailer.SendTemplateEmail([]string{userEmail}, "welcome_email", templateData)
		}(email, name)

	} else if user.Provider != "google" {
		c.AbortWithError(http.StatusConflict, errors.New("Please sign in with your password"))
		return
	}

	if isUserSuspended(user.ID.String()) {
		c.AbortWithError(http.StatusForbidden, errors.New("Your account has been suspended"))
		return
	}

	if err := BootstrapUserAccountState(context.Background(), user.ID, user.Role, companyID); err != nil {
		fmt.Printf("[Bootstrap Error] Failed to initialize profile/settings for Google user %s: %v\n", user.ID, err)
	}

	token, err := GenerateJWT(user.ID.String(), companyID, user.Role)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate session token"))
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Login successful",
		"token":   token,
		"role":    user.Role,
	})
}

// 3. Standard Email/Password Login
func LoginLocal(c *gin.Context) {
	var input struct {
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("Invalid input format"))
		return
	}

	var user User
	var companyID *string
	var isEmailVerified bool // Adding check for verified email

	err := config.DB.QueryRow(context.Background(),
		"SELECT id, password_hash, role, provider, company_id, is_email_verified FROM users WHERE email = $1",
		input.Email,
	).Scan(&user.ID, &user.PasswordHash, &user.Role, &user.Provider, &companyID, &isEmailVerified)

	if err != nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Invalid email or password"))
		return
	}

	if user.Provider != "local" || user.PasswordHash == nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Please sign in using Google"))
		return
	}

	err = bcrypt.CompareHashAndPassword([]byte(*user.PasswordHash), []byte(input.Password))
	if err != nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Invalid email or password"))
		return
	}

	if isUserSuspended(user.ID.String()) {
		c.AbortWithError(http.StatusForbidden, errors.New("Your account has been suspended"))
		return
	}

	if err := BootstrapUserAccountState(context.Background(), user.ID, user.Role, companyID); err != nil {
		fmt.Printf("[Bootstrap Error] Failed to initialize profile/settings for login user %s: %v\n", user.ID, err)
	}

	// OPTIONAL: Prevent login if email isn't verified yet
	/*
		if !isEmailVerified {
			c.JSON(http.StatusForbidden, gin.H{"error": "Please verify your email address before logging in.", "needsVerification": true})
			return
		}
	*/

	token, err := GenerateJWT(user.ID.String(), companyID, user.Role)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate session token"))
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Login successful",
		"token":   token,
		"role":    user.Role,
	})
}

// 4. Get Current Logged-In User
func GetCurrentUser(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("User not authenticated"))
		return
	}

	userIDStr := fmt.Sprintf("%v", userID)

	var user User
	err := config.DB.QueryRow(context.Background(),
		`SELECT id, email, full_name, role, provider, 
         COALESCE(profile_picture, ''), is_email_verified, created_at 
         FROM users WHERE id = $1`,
		userIDStr,
	).Scan(&user.ID, &user.Email, &user.FullName, &user.Role, &user.Provider,
		&user.ProfilePicture, &user.IsEmailVerified, &user.CreatedAt)

	if err != nil {
		c.AbortWithError(http.StatusNotFound, errors.New("User not found"))
		return
	}

	c.JSON(http.StatusOK, gin.H{"user": user})
}

// 5. Verify Email using the 6-Digit Code
func VerifyEmail(c *gin.Context) {
	var input struct {
		Email string `json:"email" binding:"required,email"`
		Code  string `json:"code" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email and verification code are required"})
		return
	}

	ctx := context.Background()
	var userID string
	var expiresAt time.Time

	// Find the user by email and matching code
	err := config.DB.QueryRow(ctx,
		"SELECT id, email_verification_expires FROM users WHERE email = $1 AND email_verification_code = $2",
		input.Email, input.Code,
	).Scan(&userID, &expiresAt)

	if err != nil || time.Now().After(expiresAt) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired verification code"})
		return
	}

	// Update user to verified and wipe the code out
	_, err = config.DB.Exec(ctx,
		`UPDATE users 
         SET is_email_verified = true, email_verification_code = NULL, email_verification_expires = NULL 
         WHERE id = $1`,
		userID,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify account. Please try again."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Email verified successfully! You can now log in."})
}

// 6. Request Password Reset (Generates Token & Emails Code)
func RequestPasswordReset(c *gin.Context) {
	var input struct {
		Email string `json:"email" binding:"required,email"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Valid email is required"})
		return
	}

	var userID, fullName string
	err := config.DB.QueryRow(context.Background(), "SELECT id, full_name FROM users WHERE email = $1 AND provider = 'local'", input.Email).Scan(&userID, &fullName)
	if err != nil {
		c.JSON(http.StatusOK, gin.H{"message": "If that email exists, a reset code has been sent."})
		return
	}

	resetToken := generateResetToken()
	expiryTime := time.Now().Add(1 * time.Hour)

	_, err = config.DB.Exec(context.Background(),
		"UPDATE users SET reset_password_token = $1, reset_password_expires = $2 WHERE id = $3",
		resetToken, expiryTime, userID,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate reset token"})
		return
	}

	// --- MAILER INTEGRATION: Send Password Reset Email Asynchronously ---
	go func(userEmail, userName, token string) {
		frontendURL := os.Getenv("FRONTEND_URL")
		if frontendURL == "" {
			frontendURL = config.Get("FRONTEND_URL", "http://localhost:5173")
		}

		templateData := map[string]interface{}{
			"FullName":   userName,
			"ResetToken": token,
			"ResetLink":  fmt.Sprintf("%s/reset-password?token=%s", frontendURL, token),
		}

		err := mailer.SendTemplateEmail([]string{userEmail}, "password_reset", templateData)
		if err != nil {
			fmt.Printf("[Mailer Error] Failed to send reset email to %s: %v\n", userEmail, err)
		}
	}(input.Email, fullName, resetToken)

	c.JSON(http.StatusOK, gin.H{
		"message": "If that email exists, a reset code has been sent.",
	})
}

// 7. Execute Password Reset (Updates Password)
func ResetPassword(c *gin.Context) {
	var input struct {
		Token       string `json:"token" binding:"required"`
		NewPassword string `json:"new_password" binding:"required,min=6"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token and a valid new password are required"})
		return
	}

	ctx := context.Background()
	var userID string
	var expiresAt time.Time

	err := config.DB.QueryRow(ctx,
		"SELECT id, reset_password_expires FROM users WHERE reset_password_token = $1",
		input.Token,
	).Scan(&userID, &expiresAt)

	if err != nil || time.Now().After(expiresAt) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired reset token"})
		return
	}

	hashed, _ := bcrypt.GenerateFromPassword([]byte(input.NewPassword), bcrypt.DefaultCost)
	hashString := string(hashed)

	_, err = config.DB.Exec(ctx,
		`UPDATE users 
         SET password_hash = $1, reset_password_token = NULL, reset_password_expires = NULL 
         WHERE id = $2`,
		hashString, userID,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reset password"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Password has been reset successfully. You can now log in."})
}
func ValidateToken(tokenString string) (*UserClaims, error) {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		return nil, errors.New("JWT_SECRET is not configured")
	}

	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return []byte(secret), nil
	})

	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok || !token.Valid {
		return nil, errors.New("invalid token claims")
	}

	sub, ok := claims["sub"].(string)
	if !ok || sub == "" {
		return nil, errors.New("missing subject claim")
	}

	userID, err := uuid.Parse(sub)
	if err != nil {
		return nil, fmt.Errorf("invalid subject claim: %w", err)
	}

	userClaims := &UserClaims{
		UserID: userID,
		Role:   fmt.Sprintf("%v", claims["role"]),
	}

	if companyIDRaw, ok := claims["company_id"].(string); ok && companyIDRaw != "" {
		companyID, err := uuid.Parse(companyIDRaw)
		if err != nil {
			return nil, fmt.Errorf("invalid company claim: %w", err)
		}
		userClaims.CompanyID = &companyID
	}

	if isTokenRevoked(userID.String(), claims) {
		return nil, errors.New("token has been revoked")
	}

	return userClaims, nil
}

func isUserSuspended(userID string) bool {
	var status string
	err := config.DB.QueryRow(context.Background(), "SELECT status FROM admin_user_controls WHERE user_id = $1", userID).Scan(&status)
	return err == nil && strings.EqualFold(status, "Suspended")
}

func isTokenRevoked(userID string, claims jwt.MapClaims) bool {
	var revokedAt time.Time
	err := config.DB.QueryRow(context.Background(), `
		SELECT sessions_revoked_at
		FROM admin_user_controls
		WHERE user_id = $1 AND sessions_revoked_at IS NOT NULL
	`, userID).Scan(&revokedAt)
	if err != nil {
		return false
	}

	issuedAtRaw, ok := claims["iat"].(float64)
	if !ok {
		return true
	}

	issuedAt := time.Unix(int64(issuedAtRaw), 0)
	return !issuedAt.After(revokedAt)
}
