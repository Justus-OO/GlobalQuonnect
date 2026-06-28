package middleware

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

// RequireAuth validates the JWT token, extracts user claims, and sets them in the context.
func RequireAuth(c *gin.Context) {
	// 1. Get the Authorization header
	authHeader := c.GetHeader("Authorization")
	if authHeader == "" {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
		return
	}

	// 2. Extract the token
	parts := strings.Fields(authHeader)
	if len(parts) != 2 || parts[0] != "Bearer" {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid authorization format"})
		return
	}
	tokenString := parts[1]

	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Authentication is not configured"})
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
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
		return
	}

	// 4. Extract claims and attach to the context
	if claims, ok := token.Claims.(jwt.MapClaims); ok {
		// Attach User ID
		sub, ok := claims["sub"].(string)
		if !ok || sub == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token subject"})
			return
		}
		c.Set("userID", sub)

		// Check if session was revoked by admin
		if isTokenRevoked(sub, claims) {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Session has been revoked"})
			return
		}

		// Attach User Role (Setting both "role" and "userRole" to fix mismatched lookups across handlers)
		if role, ok := claims["role"].(string); ok {
			c.Set("role", role)
			c.Set("userRole", role)
		}

		// Extract and attach CompanyID if it exists (for recruiters/admins)
		if companyID, ok := claims["company_id"].(string); ok {
			c.Set("companyID", companyID)
		}

		c.Next()
	} else {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Failed to parse token claims"})
		return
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
		// 1. Fetch the user's role from the context (Checking both keys for safety)
		userRole, exists := c.Get("role")
		if !exists {
			userRole, exists = c.Get("userRole")
		}

		if !exists || userRole == nil {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: Role identifier missing"})
			return
		}

		// 2. Safely assert to string
		roleStr, ok := userRole.(string)
		if !ok || roleStr == "" {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Invalid role format in token"})
			return
		}

		// 3. Check if the user's role is in the list of allowed roles
		isAllowed := false
		for _, role := range allowedRoles {
			if strings.EqualFold(roleStr, role) { // Case-insensitive comparison ("recruiter" == "RECRUITER")
				isAllowed = true
				break
			}
		}

		// 4. Block access if no match is found
		if !isAllowed {
			fmt.Printf("[AUTH DENIED] User attempted access with role: '%s'. Required: %v\n", roleStr, allowedRoles)
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: Insufficient privileges"})
			return
		}

		c.Next()
	}
}
