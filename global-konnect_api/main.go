package main

import (
	"global-konnect-api/auth"
	"global-konnect-api/billing"
	"global-konnect-api/config"
	"global-konnect-api/feed"
	"global-konnect-api/jobs"
	"global-konnect-api/messages"
	"global-konnect-api/middleware"
	"global-konnect-api/network"
	"global-konnect-api/profile"
	"global-konnect-api/tracker"
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// 1. Load environment variables
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on system environment variables")
	}

	// 2. Initialize Database
	config.ConnectDB()
	defer config.DB.Close()

	// 3. Production Configuration
	if os.Getenv("GIN_MODE") == "release" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.Default()

	r.Use(middleware.GlobalErrorHandler())

	// Securely trust only the local proxy in production environments
	r.SetTrustedProxies([]string{"127.0.0.1"})

	// 4. Public Health Route
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "GlobalQuonnect API is healthy"})
	})

	// 5. Public Authentication Routes (No token required)
	authRoutes := r.Group("/api/auth")
	{
		authRoutes.POST("/register", auth.RegisterLocal)
		authRoutes.POST("/login", auth.LoginLocal) // <-- Login mapped here
		authRoutes.POST("/google", auth.GoogleAuth)
	}

	// 6. Protected Routes (Require a valid JWT token)
	protectedRoutes := r.Group("/api")
	protectedRoutes.Use(middleware.RequireAuth) // The Shield
	{
		// React calls this on refresh to restore the user session
		protectedRoutes.GET("/auth/me", auth.GetCurrentUser)
		protectedRoutes.GET("/profile", profile.GetMyProfile)
		protectedRoutes.PUT("/profile", profile.UpdateMyProfile)
		protectedRoutes.GET("/network", network.GetMyNetwork)
		protectedRoutes.POST("/network/follow/:target_id", network.ToggleFollow)
		protectedRoutes.POST("/billing/upgrade", billing.UpgradeToPremium)
		// Messaging & AI Engines
		protectedRoutes.GET("/messages/conversations", messages.GetConversations)
		protectedRoutes.GET("/messages/:id", messages.GetChatHistory)
		protectedRoutes.POST("/messages/:id", messages.SendMessage)

		// AI Drafting Endpoint
		protectedRoutes.GET("/messages/:id/draft", messages.GetAIDraft)

		// Job Board Engine
		protectedRoutes.GET("/jobs", jobs.GetJobs)
		protectedRoutes.POST("/jobs/:id/apply", jobs.ApplyForJob)
		protectedRoutes.POST("/jobs/:id/draft-cover-letter", jobs.DraftCoverLetter)

		protectedRoutes.GET("/tracker/pipeline", tracker.GetPipeline)
		protectedRoutes.PUT("/tracker/:id/status", tracker.UpdateStatus)
		protectedRoutes.POST("/tracker/ai-prep", tracker.GenerateAIPrep)

		protectedRoutes.GET("/feed", feed.GetFeed)
		protectedRoutes.POST("/feed", feed.CreatePost)
		protectedRoutes.POST("/feed/:id/like", feed.ToggleLike)
		protectedRoutes.POST("/feed/:id/comment", feed.AddComment)
		protectedRoutes.POST("/feed/user/:userId/follow", feed.ToggleFollow)

		// 2. Sidebar & AI Drafting
		protectedRoutes.GET("/feed/sidebar", feed.GetSidebarData)
		protectedRoutes.POST("/feed/ai-draft", feed.DraftAIPost)

		// 3. Autonomous AI Agent
		protectedRoutes.POST("/feed/agent/trigger", feed.TriggerAgenticPost)

		// Future endpoints (e.g., creating a job, applying a job)
		// will be safely nested inside this block.
	}

	// 7. Start the Server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	r.Run(":" + port)
}
