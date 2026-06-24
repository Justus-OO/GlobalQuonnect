package middleware

import (
	"context"
	"fmt"
	"global-konnect-api/config"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

// RequireAuth validates the JWT token, extracts user claims, and sets them in the context.
func RequireAuth(c *gin.Context) {
	// 1. Get the Authorization header
	authHeader := c.GetHeader("Authorization")
	if authHeader == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
		c.Abort()
		return
	}

	// 2. Extract the token
	parts := strings.Fields(authHeader)
	if len(parts) != 2 || parts[0] != "Bearer" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid authorization format"})
		c.Abort()
		return
	}
	tokenString := parts[1]

	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Authentication is not configured"})
		c.Abort()
		return
	}

	// 3. Parse and validate the token
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return []byte(secret), nil
	})

	if err != nil || !token.Valid {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
		c.Abort()
		return
	}

	// 4. Extract claims and attach to the context
	if claims, ok := token.Claims.(jwt.MapClaims); ok {
		// Attach User ID
		sub, ok := claims["sub"].(string)
		if !ok || sub == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token subject"})
			c.Abort()
			return
		}
		c.Set("userID", sub)

		if isTokenRevoked(sub, claims) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Session has been revoked"})
			c.Abort()
			return
		}

		// Attach User Role (Ensure it's parsed as a string to avoid type assertion panics later)
		if role, ok := claims["role"].(string); ok {
			c.Set("userRole", role)
		}

		// Extract and attach CompanyID if it exists (for recruiters/admins)
		if companyID, ok := claims["company_id"].(string); ok {
			c.Set("companyID", companyID)
		}

		c.Next()
	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Failed to parse token claims"})
		c.Abort()
	}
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

// RequireRole checks if the authenticated user has the necessary permissions.
// It accepts multiple roles (e.g., RequireRole("ADMIN", "RECRUITER")) to allow shared access.
func RequireRole(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// 1. Fetch the user's role from the context (set by RequireAuth)
		userRole, exists := c.Get("userRole")
		if !exists {
			c.JSON(http.StatusForbidden, gin.H{"error": "Access denied: Role identifier missing"})
			c.Abort()
			return
		}

		// 2. Safely assert to string
		roleStr, ok := userRole.(string)
		if !ok {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid role format in token"})
			c.Abort()
			return
		}

		// 3. Check if the user's role is in the list of allowed roles
		isAllowed := false
		for _, role := range allowedRoles {
			if strings.EqualFold(roleStr, role) { // Case-insensitive comparison
				isAllowed = true
				break
			}
		}

		// 4. Block access if no match is found
		if !isAllowed {
			c.JSON(http.StatusForbidden, gin.H{"error": "Access denied: Insufficient privileges"})
			c.Abort()
			return
		}

		c.Next()
	}
}
