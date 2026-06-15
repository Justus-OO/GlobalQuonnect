package auth

import (
	"context"
	"errors"
	"fmt"
	"global-konnect-api/config"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"google.golang.org/api/idtoken"
)

// GenerateJWT creates the session token for React
func GenerateJWT(userID string, role string) (string, error) {
	secret := os.Getenv("JWT_SECRET") // e.g., "super-secret-key"
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub":  userID,
		"role": role,
		"exp":  time.Now().Add(time.Hour * 72).Unix(),
	})
	return token.SignedString([]byte(secret))
}

// 1. Standard Email/Password Registration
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

	var newUserID string
	err := config.DB.QueryRow(context.Background(),
		`INSERT INTO users (email, password_hash, full_name, role, provider) 
        VALUES ($1, $2, $3, $4, 'local') RETURNING id`,
		input.Email, &hashString, input.FullName, input.Role,
	).Scan(&newUserID)

	if err != nil {
		// We use fmt.Errorf to combine your custom message with the exact database error
		c.AbortWithError(http.StatusConflict, fmt.Errorf("Database rejected the insert: %v", err))
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "User registered successfully", "user_id": newUserID})
}

// 2. Google Sign-In / Sign-Up
func GoogleAuth(c *gin.Context) {
	var input struct {
		Credential string `json:"credential" binding:"required"` // The token from React Google button
		Role       string `json:"role"`                          // Needed if creating a new user (seeker/recruiter)
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, errors.New("Missing Google credential"))
		return
	}

	// Verify the token with Google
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
	// Check if user already exists
	err = config.DB.QueryRow(context.Background(),
		"SELECT id, role, provider FROM users WHERE email = $1", email,
	).Scan(&user.ID, &user.Role, &user.Provider)

	if err != nil {
		// User does not exist, create them!
		if input.Role == "" {
			c.AbortWithError(http.StatusBadRequest, errors.New("Role is required for new Google signups"))
			return
		}

		err = config.DB.QueryRow(context.Background(),
			`INSERT INTO users (email, full_name, role, provider, provider_id, profile_picture, is_email_verified) 
           VALUES ($1, $2, $3, 'google', $4, $5, true) RETURNING id`,
			email, name, input.Role, googleID, picture,
		).Scan(&user.ID)

		if err != nil {
			c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to create user"))
			return
		}
		user.Role = input.Role
	} else if user.Provider != "google" {
		// They signed up with a password earlier, but are trying to use Google now
		c.AbortWithError(http.StatusConflict, errors.New("Please sign in with your password"))
		return
	}

	// Generate your backend session token
	token, _ := GenerateJWT(user.ID.String(), user.Role)

	// Send it back to React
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
	// We need to retrieve the password_hash to verify it
	err := config.DB.QueryRow(context.Background(),
		"SELECT id, password_hash, role, provider FROM users WHERE email = $1",
		input.Email,
	).Scan(&user.ID, &user.PasswordHash, &user.Role, &user.Provider)

	if err != nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Invalid email or password"))
		return
	}

	// Protect against Google users trying to log in with a password
	if user.Provider != "local" || user.PasswordHash == nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Please sign in using Google"))
		return
	}

	// Compare the stored hash with the provided password
	err = bcrypt.CompareHashAndPassword([]byte(*user.PasswordHash), []byte(input.Password))
	if err != nil {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Invalid email or password"))
		return
	}

	// Passwords match! Generate the session token
	token, err := GenerateJWT(user.ID.String(), user.Role)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to generate session token"))
		return
	}

	// Send the token and user role back to React
	c.JSON(http.StatusOK, gin.H{
		"message": "Login successful",
		"token":   token,
		"role":    user.Role,
	})
}

// 4. Get Current Logged-In User
func GetCurrentUser(c *gin.Context) {
	// 1. Extract the userID securely injected by the RequireAuth middleware
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("User not authenticated"))
		return
	}

	// 2. Safely cast the interface{} to a string for the PostgreSQL query
	userIDStr := fmt.Sprintf("%v", userID)

	var user User
	// 3. Fetch user details, strictly ignoring the password hash and handling NULL pictures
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

	// 4. Return the clean User object
	c.JSON(http.StatusOK, gin.H{"user": user})
}
