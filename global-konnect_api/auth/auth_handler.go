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
	"time"

	"global-konnect-api/config"
	"global-konnect-api/mailer" // Make sure this path matches your setup

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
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

	claims := jwt.MapClaims{
		"sub":  userID,
		"role": role,
		"exp":  time.Now().Add(time.Hour * 72).Unix(),
	}

	if companyID != nil {
		claims["company_id"] = *companyID
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(secret))
}

// 1. Standard Email/Password Registration (Upgraded with Verification Code)
func RegisterLocal(c *gin.Context) {
	var input struct {
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required,min=6"`
		FullName string `json:"full_name" binding:"required"`
		Role     string `json:"role" binding:"required"` // 'seeker' or 'recruiter'
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, err)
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
        VALUES ($1, $2, $3, $4, 'local', $5, $6, false) RETURNING id`,
		input.Email, &hashString, input.FullName, input.Role, verificationCode, expiryTime,
	).Scan(&newUserID)

	if err != nil {
		c.AbortWithError(http.StatusConflict, fmt.Errorf("Database rejected the insert: %v", err))
		return
	}

	// --- MAILER INTEGRATION: Send Verification Code Asynchronously ---
	go func(userEmail, userName, code string) {
		templateData := map[string]interface{}{
			"FullName":         userName,
			"Email":            userEmail,
			"VerificationCode": code, // The 6-digit code injected into the email
		}

		// Make sure you have a template with slug 'verify_email' in your db!
		err := mailer.SendTemplateEmail([]string{userEmail}, "verify_email", templateData)
		if err != nil {
			fmt.Printf("[Mailer Error] Failed to send verification email to %s: %v\n", userEmail, err)
		}
	}(input.Email, input.FullName, verificationCode)

	c.JSON(http.StatusCreated, gin.H{
		"message": "User registered. Please check your email for the verification code.",
		"user_id": newUserID,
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

	token, _ := GenerateJWT(user.ID.String(), companyID, user.Role)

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
			frontendURL = "http://localhost:5173"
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
