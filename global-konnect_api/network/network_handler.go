package network

import (
	"context"
	"errors"
	"fmt"
	"net/http"

	"global-konnect-api/config"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// Represents a connection in your React frontend
type Connection struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Role        string `json:"role"`
	Company     string `json:"company"`
	IsFollowing bool   `json:"isFollowing"`
	AvatarInit  string `json:"avatarInit"`
	Grad        string `json:"grad"`
}

// 1. Fetch all connections
func GetMyNetwork(c *gin.Context) {
	// Securely extract userID
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// Log network access
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:      uuid.MustParse(userIDStr),
			Type:        "NETWORK_VIEW",
			Status:      notifications.ActivityStatusSuccess,
			Description: "Viewing network connections",
			IPAddress:   c.ClientIP(),
			UserAgent:   c.Request.UserAgent(),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}()

	// In a real app, you'd fetch recommendations AND current follows.
	// This query fetches people you follow.
	query := `
       SELECT u.id, u.full_name, COALESCE(p.headline, 'Member'), 
              COALESCE(p.experience->0->>'company', 'Independent') AS company
       FROM user_follows uf
       JOIN users u ON u.id = uf.following_id
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE uf.follower_id = $1
    `

	rows, err := config.DB.Query(context.Background(), query, userIDStr)
	if err != nil {
		// Log the exact query error to the terminal
		fmt.Printf("[NETWORK DB ERROR] Query failed for user %s: %v\n", userIDStr, err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to fetch network"))
		return
	}
	defer rows.Close()

	var connections []Connection
	for rows.Next() {
		var conn Connection
		err := rows.Scan(&conn.ID, &conn.Name, &conn.Role, &conn.Company)
		if err == nil {
			conn.IsFollowing = true // Since they are in the follows table
			if len(conn.Name) > 0 {
				conn.AvatarInit = string(conn.Name[0])
			}
			conn.Grad = "from-blue-600 to-indigo-600" // You can randomize this in Go if desired
			connections = append(connections, conn)
		} else {
			// Catch any errors that happen while reading the rows
			fmt.Printf("[NETWORK ROW SCAN ERROR]: %v\n", err)
		}
	}

	// If empty, return an empty array instead of null
	if connections == nil {
		connections = []Connection{}
	}
	c.JSON(http.StatusOK, connections)
}

// 2. Toggle Follow / Unfollow
func ToggleFollow(c *gin.Context) {
	// Securely extract userID
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	followerID := fmt.Sprintf("%v", userID)
	followingID := c.Param("target_id")

	// Check if already following
	var isFollowingDb bool
	err := config.DB.QueryRow(context.Background(),
		"SELECT EXISTS(SELECT 1 FROM user_follows WHERE follower_id = $1 AND following_id = $2)",
		followerID, followingID).Scan(&isFollowingDb)

	if err != nil {
		fmt.Printf("[NETWORK DB ERROR] Toggle check failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Database error"))
		return
	}

	if isFollowingDb {
		// Unfollow
		_, err = config.DB.Exec(context.Background(), "DELETE FROM user_follows WHERE follower_id = $1 AND following_id = $2", followerID, followingID)
		if err != nil {
			fmt.Printf("[NETWORK DB ERROR] Delete follow failed: %v\n", err)
			c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to unfollow"))
			return
		}
		c.JSON(http.StatusOK, gin.H{"message": "Unfollowed successfully", "isFollowing": false})
	} else {
		// Follow
		_, err = config.DB.Exec(context.Background(), "INSERT INTO user_follows (follower_id, following_id) VALUES ($1, $2)", followerID, followingID)
		if err != nil {
			fmt.Printf("[NETWORK DB ERROR] Insert follow failed: %v\n", err)
			c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to follow"))
			return
		}
		c.JSON(http.StatusOK, gin.H{"message": "Followed successfully", "isFollowing": true})
	}
}

// 3. Get Network Recommendations (People you might know/want to follow)
func GetRecommendations(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// SQL: Fetch users excluding the current user.
	// Uses a LEFT JOIN to check if the current user is ALREADY following them.
	query := `
       SELECT 
           u.id, 
           u.full_name, 
           COALESCE(p.headline, 'Professional'), 
           COALESCE(p.experience->0->>'company', 'Independent') AS company,
           CASE WHEN uf.follower_id IS NOT NULL THEN TRUE ELSE FALSE END as is_following
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       LEFT JOIN user_follows uf ON uf.following_id = u.id AND uf.follower_id = $1
       WHERE u.id != $1
       ORDER BY RANDOM() -- Randomize suggestions for now
       LIMIT 10
    `

	rows, err := config.DB.Query(context.Background(), query, userIDStr)
	if err != nil {
		fmt.Printf("[NETWORK DB ERROR] Discovery query failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to fetch recommendations"))
		return
	}
	defer rows.Close()

	var connections []Connection
	for rows.Next() {
		var conn Connection
		err := rows.Scan(&conn.ID, &conn.Name, &conn.Role, &conn.Company, &conn.IsFollowing)
		if err == nil {
			if len(conn.Name) > 0 {
				conn.AvatarInit = string(conn.Name[0])
			}
			conn.Grad = "from-emerald-400 to-teal-500" // Distinct color for recommendations
			connections = append(connections, conn)
		}
	}

	if connections == nil {
		connections = []Connection{}
	}
	c.JSON(http.StatusOK, connections)
}

// 4. Get My Followers (People following me)
func GetMyFollowers(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("Unauthorized"))
		return
	}
	userIDStr := fmt.Sprintf("%v", userID)

	// SQL: Find users who follow ME (following_id = me),
	// and check if I am following THEM back (LEFT JOIN).
	query := `
       SELECT 
           u.id, 
           u.full_name, 
           COALESCE(p.headline, 'Professional'), 
           COALESCE(p.experience->0->>'company', 'Independent') AS company,
           CASE WHEN my_follows.follower_id IS NOT NULL THEN TRUE ELSE FALSE END as is_following_back
       FROM user_follows uf
       JOIN users u ON u.id = uf.follower_id
       LEFT JOIN user_profiles p ON u.id = p.user_id
       -- Check if I follow them back
       LEFT JOIN user_follows my_follows ON my_follows.following_id = u.id AND my_follows.follower_id = $1
       WHERE uf.following_id = $1
    `

	rows, err := config.DB.Query(context.Background(), query, userIDStr)
	if err != nil {
		fmt.Printf("[NETWORK DB ERROR] Followers query failed: %v\n", err)
		c.AbortWithError(http.StatusInternalServerError, errors.New("Failed to fetch followers"))
		return
	}
	defer rows.Close()

	var connections []Connection
	for rows.Next() {
		var conn Connection
		err := rows.Scan(&conn.ID, &conn.Name, &conn.Role, &conn.Company, &conn.IsFollowing)
		if err == nil {
			if len(conn.Name) > 0 {
				conn.AvatarInit = string(conn.Name[0])
			}
			conn.Grad = "from-purple-500 to-indigo-500"
			connections = append(connections, conn)
		}
	}

	if connections == nil {
		connections = []Connection{}
	}
	c.JSON(http.StatusOK, connections)
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
