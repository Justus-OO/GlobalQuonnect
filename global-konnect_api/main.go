package main

import (
	"global-konnect-api/applications"
	"global-konnect-api/auth"
	"global-konnect-api/billing"
	"global-konnect-api/config"
	"global-konnect-api/dashboard" // New Dashboard Package
	"global-konnect-api/feed"
	"global-konnect-api/jobs"
	"global-konnect-api/messages"
	"global-konnect-api/middleware"
	"global-konnect-api/network"
	"global-konnect-api/profile"
	"global-konnect-api/recruiter"
	"global-konnect-api/storage"
	"global-konnect-api/tracker"
	"global-konnect-api/workers"
	"log"
	"os"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on system environment variables")
	}

	config.ConnectDB()
	if err := config.InitSysConfig(); err != nil {
		log.Fatalf("Fatal: Could not initialize system configs: %v", err)
	}
	defer config.DB.Close()
	workers.StartJobEngine()

	if err := storage.InitB2(); err != nil {
		log.Fatalf("Failed to initialize Backblaze B2: %v", err)
	}

	if os.Getenv("GIN_MODE") == "release" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	r.Use(middleware.GlobalErrorHandler())
	r.SetTrustedProxies([]string{"127.0.0.1"})

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "GlobalKonnect API is healthy"})
	})
	r.GET("/api/start-agent", feed.TriggerAgenticPost)
	r.GET("/ws", messages.RegisterConnection)

	authRoutes := r.Group("/api/auth")
	{
		authRoutes.POST("/register", auth.RegisterLocal)
		authRoutes.POST("/login", auth.LoginLocal)
		authRoutes.POST("/google", auth.GoogleAuth)
		authRoutes.POST("/verify-email", auth.VerifyEmail)
		authRoutes.POST("/request-reset", auth.RequestPasswordReset)
		authRoutes.POST("/reset-password", auth.ResetPassword)
	}

	protectedRoutes := r.Group("/api")
	protectedRoutes.Use(middleware.RequireAuth)
	{
		// Auth & User Session
		protectedRoutes.GET("/auth/me", auth.GetCurrentUser)

		// Dashboard Analytics
		protectedRoutes.GET("/dashboard/metrics", dashboard.GetDashboardMetrics)

		// Profile & Resume AI
		protectedRoutes.GET("/profile", profile.GetMyProfile)
		protectedRoutes.PUT("/profile", profile.UpdateMyProfile)
		protectedRoutes.POST("/profile/parse-cv", profile.ParseCV)

		// Network & Billing
		protectedRoutes.GET("/network", network.GetMyNetwork)
		protectedRoutes.POST("/network/follow/:target_id", network.ToggleFollow)
		protectedRoutes.POST("/billing/upgrade", billing.UpgradeToPremium)

		protectedRoutes.GET("/network/followers", network.GetMyFollowers) // People following me
		protectedRoutes.GET("/network/discover", network.GetRecommendations)

		// Messaging & AI Engines
		protectedRoutes.GET("/messages/conversations", messages.GetConversations)
		protectedRoutes.GET("/messages/:id", messages.GetChatHistory)
		protectedRoutes.POST("/messages/:id", messages.SendMessage)
		protectedRoutes.GET("/messages/:id/draft", messages.GetAIDraft)

		// Job Board & Application Tracker
		protectedRoutes.GET("/jobs", jobs.GetJobs)
		protectedRoutes.POST("/jobs/:id/draft-cover-letter", jobs.DraftCoverLetter)
		protectedRoutes.GET("/profile/generate-cv", jobs.GenerateCV)

		protectedRoutes.GET("/tracker/pipeline", tracker.GetPipeline)
		protectedRoutes.PUT("/tracker/:id/status", tracker.UpdateStatus)
		protectedRoutes.POST("/tracker/ai-prep", tracker.GenerateAIPrep)

		// Social Feed
		protectedRoutes.GET("/feed", feed.GetFeed)
		protectedRoutes.POST("/feed", feed.CreatePost)
		protectedRoutes.POST("/feed/:id/like", feed.ToggleLike)
		protectedRoutes.POST("/feed/:id/comment", feed.AddComment)
		protectedRoutes.POST("/feed/user/:userId/follow", feed.ToggleFollow)
		protectedRoutes.GET("/feed/sidebar", feed.GetSidebarData)
		protectedRoutes.POST("/feed/ai-draft", feed.DraftAIPost)
		protectedRoutes.POST("/feed/agent/trigger", feed.TriggerAgenticPost)
		protectedRoutes.POST("/feed/:id/vote", feed.VotePoll)
		protectedRoutes.GET("/feed/tags", feed.GetFollowedTags)
		protectedRoutes.POST("/feed/tags/toggle", feed.ToggleFollowTag)
		protectedRoutes.GET("/messages/connections", messages.GetAvailableConnections)
		protectedRoutes.POST("/messages/conversations", messages.StartNewConversation)
		protectedRoutes.POST("/jobs/:id/apply", applications.ApplyForJob)

		protectedRoutes.POST("/request-reset", auth.RequestPasswordReset)
	}

	// ==========================================
	// RECRUITER ROUTES
	// ==========================================
	recruiterRoutes := r.Group("/api/recruiter")
	recruiterRoutes.Use(middleware.RequireAuth, middleware.RequireRole("RECRUITER"))
	{
		// 1. Manage Jobs
		recruiterRoutes.GET("/jobs", recruiter.GetCompanyJobs)
		recruiterRoutes.POST("/jobs", recruiter.CreateRequisition)
		recruiterRoutes.PUT("/jobs/:id", recruiter.UpdateJob)
		recruiterRoutes.POST("/jobs/bulk-status", recruiter.BulkUpdateJobStatus)
		recruiterRoutes.POST("/jobs/bulk-delete", recruiter.BulkDeleteJobs)
		recruiterRoutes.POST("/jobs/:id/duplicate", recruiter.DuplicateJob)

		recruiterRoutes.GET("/talent/search", recruiter.SearchTalent)
		recruiterRoutes.POST("/talent/:id/save", recruiter.ToggleSaveCandidate)
		recruiterRoutes.POST("/talent/:id/invite", recruiter.InviteCandidate)

		recruiterRoutes.GET("/dashboard", recruiter.GetDashboardSnapshot)

		recruiterRoutes.GET("/billing/overview", recruiter.GetBillingOverview)
		recruiterRoutes.GET("/billing/invoices", recruiter.GetInvoices)
		recruiterRoutes.GET("/billing/compliance", recruiter.GetComplianceInfo)
		recruiterRoutes.PUT("/billing/compliance", recruiter.UpdateComplianceInfo)
		recruiterRoutes.GET("/billing/methods", recruiter.GetPaymentMethods)

		// 2. ATS & Pipeline
		recruiterRoutes.GET("/ats/dropdown", recruiter.GetATSJobDropdown)
		recruiterRoutes.GET("/ats/jobs/:jobId/applicants", recruiter.GetJobApplicants)
		recruiterRoutes.PUT("/ats/applicants/:id/stage", recruiter.UpdateApplicantStage)
		recruiterRoutes.GET("/ats/applicants/:id/resume", recruiter.GetApplicantResume)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	r.Run(":" + port)
}
