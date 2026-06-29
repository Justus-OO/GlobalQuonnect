package main

import (
	"global-konnect-api/admin"
	"global-konnect-api/applications"
	"global-konnect-api/auth"
	"global-konnect-api/billing"
	"global-konnect-api/config"
	"global-konnect-api/dashboard"
	"global-konnect-api/feed"
	"global-konnect-api/jobs"
	"global-konnect-api/messages"
	"global-konnect-api/middleware"
	"global-konnect-api/network"
	"global-konnect-api/notifications"
	"global-konnect-api/payment"
	"global-konnect-api/profile"
	"global-konnect-api/publiccontent"
	"global-konnect-api/recruiter"
	"global-konnect-api/storage"
	"global-konnect-api/tracker"
	"global-konnect-api/workers"
	"log"
	"os"
	"strings"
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
	if err := admin.InitAdminSchema(); err != nil {
		log.Fatalf("Fatal: Could not initialize admin schema: %v", err)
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
		AllowOrigins:     allowedOrigins(),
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
	r.GET("/ws", messages.RegisterConnection)

	// ==========================================
	// PUBLIC ROUTES
	// ==========================================
	authRoutes := r.Group("/api/auth")
	{
		authRoutes.POST("/register/seeker", auth.RegisterSeeker)
		authRoutes.POST("/register/recruiter", auth.RegisterRecruiter)

		authRoutes.POST("/login", auth.LoginLocal)
		authRoutes.POST("/google", auth.GoogleAuth)
		authRoutes.POST("/verify-email", auth.VerifyEmail)
		authRoutes.POST("/request-reset", auth.RequestPasswordReset)
		authRoutes.POST("/reset-password", auth.ResetPassword)
	}
	r.GET("/api/jobs/public", jobs.GetPublicJobs)
	r.GET("/api/public/about", publiccontent.GetAboutContent)
	r.GET("/api/public/contact", publiccontent.GetContactContent)
	r.GET("/api/public/pricing", publiccontent.GetPricingContent)

	webhookRoutes := r.Group("/api/webhooks")
	{
		webhookRoutes.POST("/mpesa/callback", payment.HandleMpesaCallback)
		webhookRoutes.POST("/stripe", payment.HandleStripeWebhook)
		webhookRoutes.POST("/paystack", payment.HandlePaystackWebhook)
	}

	// ==========================================
	// PROTECTED USER ROUTES
	// ==========================================
	protectedRoutes := r.Group("/api")
	protectedRoutes.Use(middleware.RequireAuth)
	{
		protectedRoutes.GET("/auth/me", auth.GetCurrentUser)
		protectedRoutes.GET("/dashboard/metrics", dashboard.GetDashboardMetrics)

		protectedRoutes.GET("/profile", profile.GetMyProfile)
		protectedRoutes.PUT("/profile", profile.UpdateMyProfile)
		protectedRoutes.POST("/profile/parse-cv", profile.ParseCV)

		// ==========================================
		// NOTIFICATION ROUTES
		// ==========================================
		protectedRoutes.GET("/notifications", notifications.GetNotifications)
		protectedRoutes.POST("/notifications", notifications.CreateNotification)
		protectedRoutes.GET("/notifications/unread-count", notifications.GetUnreadCount)
		protectedRoutes.PUT("/notifications/:id/read", notifications.MarkAsRead)
		protectedRoutes.POST("/notifications/mark-all-read", notifications.MarkAllAsRead)
		protectedRoutes.DELETE("/notifications/:id", notifications.DeleteNotification)

		// Notification Preferences
		protectedRoutes.GET("/notification-preferences", notifications.GetNotificationPreferences)
		protectedRoutes.PUT("/notification-preferences", notifications.UpdateNotificationPreferences)
		protectedRoutes.POST("/notification-preferences/reset", notifications.ResetNotificationPreferences)
		protectedRoutes.POST("/notification-preferences/disable-all", notifications.DisableAllNotifications)
		protectedRoutes.POST("/notification-preferences/enable-all", notifications.EnableAllNotifications)

		// Activity Logs (Personal)
		protectedRoutes.GET("/activity-logs", notifications.GetActivityLogs)
		protectedRoutes.GET("/activity-logs/:id", notifications.GetActivityDetails)
		protectedRoutes.GET("/activity-logs/summary", notifications.GetActivitySummary)

		// ==========================================
		// END NOTIFICATION ROUTES
		// ==========================================

		protectedRoutes.GET("/network", network.GetMyNetwork)
		protectedRoutes.POST("/network/follow/:target_id", network.ToggleFollow)
		protectedRoutes.POST("/billing/upgrade", billing.UpgradeToPremium)

		protectedRoutes.GET("/network/followers", network.GetMyFollowers) // People following me
		protectedRoutes.GET("/network/discover", network.GetRecommendations)

		protectedRoutes.GET("/messages/conversations", messages.GetConversations)
		protectedRoutes.GET("/messages/:id", messages.GetChatHistory)
		protectedRoutes.POST("/messages/:id", messages.SendMessage)
		protectedRoutes.GET("/messages/:id/draft", messages.GetAIDraft)

		protectedRoutes.GET("/jobs", jobs.GetJobs)
		protectedRoutes.POST("/jobs/:id/draft-cover-letter", jobs.DraftCoverLetter)
		protectedRoutes.GET("/profile/generate-cv", jobs.GenerateCV)

		protectedRoutes.GET("/tracker/pipeline", tracker.GetPipeline)
		protectedRoutes.PUT("/tracker/:id/status", tracker.UpdateStatus)
		protectedRoutes.POST("/tracker/ai-prep", tracker.GenerateAIPrep)

		protectedRoutes.GET("/feed", feed.GetFeed)
		protectedRoutes.POST("/feed", feed.CreatePost)
		protectedRoutes.POST("/feed/:id/like", feed.ToggleLike)
		protectedRoutes.POST("/feed/:id/comment", feed.AddComment)
		protectedRoutes.POST("/feed/:id/repost", feed.RepostPost)
		protectedRoutes.POST("/feed/:id/vote", feed.VotePoll)
		protectedRoutes.POST("/feed/user/:userId/follow", feed.ToggleFollow)
		protectedRoutes.GET("/feed/sidebar", feed.GetSidebarData)
		protectedRoutes.POST("/feed/ai-draft", feed.DraftAIPost)
		protectedRoutes.POST("/feed/agent/trigger", feed.TriggerAgenticPost)
		protectedRoutes.GET("/feed/tags", feed.GetFollowedTags)
		protectedRoutes.POST("/feed/tags/toggle", feed.ToggleFollowTag)

		// Connections & Apps
		protectedRoutes.GET("/messages/connections", messages.GetAvailableConnections)
		protectedRoutes.POST("/messages/conversations", messages.StartNewConversation)
		protectedRoutes.POST("/jobs/:id/apply", applications.ApplyForJob)

		protectedRoutes.POST("/request-reset", auth.RequestPasswordReset)

		// PAYMENT ACTIONS (Protected)
		paymentRoutes := protectedRoutes.Group("/payment")
		{
			paymentRoutes.POST("/mpesa/initialize", payment.InitializeMpesaPayment)
			paymentRoutes.GET("/mpesa/verify/:reference", payment.VerifyMpesaPayment)

		}
	}

	// ==========================================
	// ADMIN ROUTES
	// ==========================================
	adminRoutes := r.Group("/api/admin")
	adminRoutes.Use(middleware.RequireAuth, middleware.RequireRole("admin"))
	{
		adminRoutes.GET("/jobs", admin.GetSystemJobs)
		adminRoutes.POST("/jobs/action", admin.ExecuteSystemAction)
		adminRoutes.PUT("/jobs/:id", admin.UpdateSystemJobConfig)

		adminRoutes.GET("/users", admin.ListUsers)
		adminRoutes.GET("/users/export", admin.ExportUsersCSV)
		adminRoutes.POST("/users", admin.CreateUser)
		adminRoutes.PUT("/users/:id", admin.UpdateUser)
		adminRoutes.PATCH("/users/:id/status", admin.SetUserStatus)
		adminRoutes.DELETE("/users/:id", admin.DeleteUser)
		adminRoutes.POST("/users/bulk", admin.BulkUserAction)
		adminRoutes.POST("/users/:id/password-reset", admin.SendPasswordReset)
		adminRoutes.POST("/users/:id/force-logout", admin.ForceLogout)

		adminRoutes.GET("/reports", admin.GetReportsDashboard)

		adminRoutes.POST("/reports", admin.GenerateReport)
		adminRoutes.GET("/reports/:id/download", admin.DownloadReport)

		adminRoutes.GET("/billing", admin.GetBillingDashboard)
		adminRoutes.GET("/billing/transactions", admin.ListBillingTransactions)
		adminRoutes.POST("/billing/transactions", admin.CreateBillingTransaction)
		adminRoutes.GET("/billing/transactions/export", admin.ExportBillingLedger)
		adminRoutes.POST("/billing/transactions/bulk", admin.BulkBillingTransactions)
		adminRoutes.GET("/billing/transactions/:id", admin.GetBillingTransaction)
		adminRoutes.POST("/billing/transactions/:id/refund", admin.RefundBillingTransaction)
		adminRoutes.GET("/billing/subscriptions", admin.ListBillingSubscriptions)
		adminRoutes.GET("/billing/subscriptions/:id", admin.GetBillingSubscription)
		adminRoutes.PATCH("/billing/subscriptions/:id/plan", admin.UpdateSubscriptionPlan)
		adminRoutes.POST("/billing/subscriptions/:id/credits", admin.GrantSubscriptionCredits)
		adminRoutes.POST("/billing/subscriptions/:id/cancel", admin.CancelBillingSubscription)
		adminRoutes.GET("/billing/pricing/plans", admin.ListPricingPlans)
		adminRoutes.POST("/billing/pricing/plans", admin.CreatePricingPlan)
		adminRoutes.PUT("/billing/pricing/plans/:id", admin.UpdatePricingPlan)
		adminRoutes.DELETE("/billing/pricing/plans/:id", admin.DeactivatePricingPlan)
		adminRoutes.GET("/billing/gateway-logs", admin.ListGatewayLogs)
		adminRoutes.POST("/billing/gateway-logs", admin.RecordGatewayEvent)
		adminRoutes.POST("/billing/gateway-logs/:id/replay", admin.ReplayGatewayEvent)

		// ==========================================
		// AUDIT & ACTIVITY LOGGING ROUTES
		// ==========================================
		adminRoutes.GET("/audit-logs", notifications.GetAuditLogs)
		adminRoutes.GET("/activity-logs", notifications.GetActivityLogs)
		adminRoutes.GET("/activity-logs/:id", notifications.GetActivityDetails)
	}

	// ==========================================
	// RECRUITER ROUTES
	// ==========================================
	recruiterRoutes := r.Group("/api/recruiter")
	recruiterRoutes.Use(middleware.RequireAuth, middleware.RequireRole("recruiter"))
	{
		// 1. Manage Jobs
		recruiterRoutes.GET("/jobs", recruiter.GetCompanyJobs)
		recruiterRoutes.POST("/jobs", recruiter.CreateRequisition)
		recruiterRoutes.PUT("/jobs/:id", recruiter.UpdateJob)
		recruiterRoutes.POST("/jobs/bulk-status", recruiter.BulkUpdateJobStatus)
		recruiterRoutes.POST("/jobs/bulk-delete", recruiter.BulkDeleteJobs)
		recruiterRoutes.POST("/jobs/:id/duplicate", recruiter.DuplicateJob)
		recruiterRoutes.GET("/ats/applicants/messageable", messages.GetMessageableApplicants)

		// Talent Sourcing
		recruiterRoutes.GET("/talent/search", recruiter.SearchTalent)
		recruiterRoutes.POST("/talent/:id/save", recruiter.ToggleSaveCandidate)
		recruiterRoutes.POST("/talent/:id/invite", recruiter.InviteCandidate)

		// Dashboard
		recruiterRoutes.GET("/dashboard", recruiter.GetDashboardSnapshot)

		// Billing & Compliance
		recruiterRoutes.GET("/billing/overview", recruiter.GetBillingOverview)
		recruiterRoutes.GET("/billing/invoices", recruiter.GetInvoices)
		recruiterRoutes.GET("/billing/compliance", recruiter.GetComplianceInfo)
		recruiterRoutes.PUT("/billing/compliance", recruiter.UpdateComplianceInfo)
		recruiterRoutes.POST("/billing/methods", recruiter.AddPaymentMethod)
		recruiterRoutes.PUT("/billing/methods/:id/default", recruiter.SetDefaultPaymentMethod)
		recruiterRoutes.GET("/billing/methods", recruiter.GetPaymentMethods)
		recruiterRoutes.POST("/billing/cancel", recruiter.CancelSubscription)
		recruiterRoutes.GET("/billing/export", recruiter.ExportInvoicesCSV)
		recruiterRoutes.POST("/billing/upgrade", recruiter.UpgradeSubscription)
		recruiterRoutes.POST("/billing/verify-upgrade", recruiter.VerifyAndUpgradePlan)

		// 2. ATS & Pipeline
		recruiterRoutes.GET("/ats/dropdown", recruiter.GetATSJobDropdown)
		recruiterRoutes.GET("/ats/jobs/:jobId/applicants", recruiter.GetJobApplicants)
		recruiterRoutes.PUT("/ats/applicants/:id/stage", recruiter.UpdateApplicantStage)
		recruiterRoutes.GET("/ats/applicants/:id/resume", recruiter.GetApplicantResume)
		recruiterRoutes.POST("/ats/applicants/:id/analyze", recruiter.AnalyzeApplicant)

		recruiterRoutes.POST("/ats/auto-source", recruiter.AutoSourceCandidates)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	r.Run(":" + port)
}

func allowedOrigins() []string {
	origins := []string{"http://localhost:5173"}

	if frontendURL := strings.TrimSpace(os.Getenv("FRONTEND_URL")); frontendURL != "" {
		origins = append(origins, frontendURL)
	}

	for _, origin := range strings.Split(os.Getenv("CORS_ALLOWED_ORIGINS"), ",") {
		if trimmed := strings.TrimSpace(origin); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	return origins
}
