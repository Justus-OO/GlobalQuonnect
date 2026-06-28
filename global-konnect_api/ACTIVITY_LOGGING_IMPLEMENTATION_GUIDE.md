# Activity Logging Implementation Guide

## Overview
This guide provides comprehensive instructions for implementing activity logging throughout all GlobalKonnect API handlers. The logging system tracks all user actions, maintains audit trails, and enables real-time notifications.

## Current Status
- ✅ Notification system infrastructure complete (11 database tables)
- ✅ Activity logging framework ready
- ✅ Helper functions available in all handlers
- ✅ Imports added to all critical handlers

**Handlers with logging implemented:**
- applications/app_handler.go - ApplyForJob (DONE)
- messages/message_handler.go - SendMessage (DONE)

**Handlers ready for logging implementation:**
- profile/profile_handler.go
- network/network_handler.go
- feed/feed_handler.go
- recruiter/recruiter_jobs.go
- jobs/job_handler.go
- admin/admin_handler.go, billing/admin_handler.go, report/admin_handler.go
- billing/billing_handler.go
- tracker/tracker_handler.go
- dashboard/dashboard_handler.go
- mailer/mailer_handler.go
- And others...

## Code Patterns

### 1. Basic Activity Logging Pattern

```go
// At the beginning of a function
startTime := time.Now()
userID, _ := c.Get("userID")
userIDStr := fmt.Sprintf("%v", userID)

// Log the attempt
go func() {
    logInput := notifications.LogActivityInput{
        UserID:       uuid.MustParse(userIDStr),
        Type:         notifications.ActivityTypeProfileUpdate,
        Status:       notifications.ActivityStatusPending,
        Description:  "Attempting to update profile",
        IPAddress:    c.ClientIP(),
        UserAgent:    c.Request.UserAgent(),
        ResourceType: strPtr("profile"),
        ResourceID:   uuidPtr(uuid.MustParse(userIDStr)),
    }
    _ = notifications.LogActivity(context.Background(), logInput)
}()

// ... function logic ...

// At the end (on success)
duration := time.Since(startTime).Milliseconds()
go func() {
    logInput := notifications.LogActivityInput{
        UserID:       uuid.MustParse(userIDStr),
        Type:         notifications.ActivityTypeProfileUpdate,
        Status:       notifications.ActivityStatusSuccess,
        Description:  "Successfully updated profile",
        IPAddress:    c.ClientIP(),
        UserAgent:    c.Request.UserAgent(),
        ResourceType: strPtr("profile"),
        ResourceID:   uuidPtr(uuid.MustParse(userIDStr)),
        DurationMs:   &duration,
    }
    _ = notifications.LogActivity(context.Background(), logInput)
}()

c.JSON(http.StatusOK, result)
```

### 2. Error Logging Pattern

```go
// When an error occurs
errMsg := "Profile not found"
go func() {
    logInput := notifications.LogActivityInput{
        UserID:       uuid.MustParse(userIDStr),
        Type:         notifications.ActivityTypeProfileUpdate,
        Status:       notifications.ActivityStatusFailure,
        Description:  errMsg,
        IPAddress:    c.ClientIP(),
        UserAgent:    c.Request.UserAgent(),
        ErrorMessage: &errMsg,
    }
    _ = notifications.LogActivity(context.Background(), logInput)
}()
c.JSON(http.StatusNotFound, gin.H{"error": errMsg})
```

### 3. Notification Sending Pattern

```go
// When sending notifications to users about events
go func() {
    ctx := context.Background()
    
    // Create notification
    notifInput := notifications.CreateNotificationInput{
        UserID:           recipientUserID,
        Type:             notifications.NotificationTypeJobApplication,
        Priority:         notifications.PriorityNormal,
        Title:            "New Application Received",
        Content:          fmt.Sprintf("New application for %s position", jobTitle),
        RelatedUserID:    userIDPtr,
        RelatedResourceID: jobIDPtr,
    }
    
    notifID, err := notifications.CreateNotification(ctx, notifInput)
    if err == nil {
        // Send via email if user prefers
        _ = notifications.SendNotificationWithEmail(ctx, notifID, recipientUserID, 
            "job_application", 
            map[string]interface{}{
                "ApplicantName": applicantName,
                "JobTitle":      jobTitle,
            }, 
            true)
    }
}()
```

## Activity Types Reference

```go
// User Authentication
ActivityTypeLogin              = "LOGIN"
ActivityTypeLogout             = "LOGOUT"
ActivityTypeRegister           = "REGISTER"

// Profile Management
ActivityTypeProfileView        = "PROFILE_VIEW"
ActivityTypeProfileUpdate      = "PROFILE_UPDATE"
ActivityTypeProfileDelete      = "PROFILE_DELETE"

// Job Operations
ActivityTypeJobCreate          = "JOB_CREATE"
ActivityTypeJobUpdate          = "JOB_UPDATE"
ActivityTypeJobDelete          = "JOB_DELETE"
ActivityTypeJobSearch          = "JOB_SEARCH"
ActivityTypeJobApply           = "JOB_APPLY"
ActivityTypeJobViewDetails     = "JOB_VIEW_DETAILS"

// Social/Network
ActivityTypeFollowUser         = "FOLLOW_USER"
ActivityTypeUnfollowUser       = "UNFOLLOW_USER"

// Messages & Communication
ActivityTypeMessageSend        = "MESSAGE_SEND"
ActivityTypeMessageRead        = "MESSAGE_READ"
ActivityTypeMessageDelete      = "MESSAGE_DELETE"

// Feed & Posts
ActivityTypeCreatePost         = "CREATE_POST"
ActivityTypeUpdatePost         = "UPDATE_POST"
ActivityTypeDeletePost         = "DELETE_POST"
ActivityTypeLikePost           = "LIKE_POST"
ActivityTypeCommentPost        = "COMMENT_POST"

// Admin Actions
ActivityTypeAdminLogin         = "ADMIN_LOGIN"
ActivityTypeUserModeration     = "USER_MODERATION"
ActivityTypeJobModeration      = "JOB_MODERATION"
ActivityTypeReportHandle       = "REPORT_HANDLE"

// Billing
ActivityTypeBillingUpdate      = "BILLING_UPDATE"
ActivityTypeSubscriptionChange = "SUBSCRIPTION_CHANGE"
ActivityTypePaymentProcessed   = "PAYMENT_PROCESSED"
```

## Handler Implementation Checklist

### profile/profile_handler.go
- [ ] GetMyProfile - Log profile view (ActivityTypeProfileView)
- [ ] UpdateMyProfile - Log profile update with before/after values
- [ ] ParseCV - Log CV parsing attempt and success/failure
- [ ] GetProfileCompletion - Log profile completion check
- [ ] UploadProfilePicture - Log avatar upload

### network/network_handler.go
- [ ] ToggleFollow - Log follow/unfollow actions
- [ ] GetMyNetwork - Log network view
- [ ] GetFollowers - Log followers list access
- [ ] GetFollowing - Log following list access

### feed/feed_handler.go
- [ ] CreatePost - Log post creation (ActivityTypeCreatePost)
- [ ] UpdatePost - Log post updates
- [ ] DeletePost - Log post deletion
- [ ] ToggleLike - Log like/unlike (ActivityTypeLikePost)
- [ ] AddComment - Log comment creation

### jobs/job_handler.go
- [ ] GetJobs - Log job search with query parameters
- [ ] GetPublicJobs - Log public job board access
- [ ] GetJobDetails - Log job view (ActivityTypeJobViewDetails)
- [ ] DraftCoverLetter - Log AI cover letter generation
- [ ] GenerateCV - Log CV generation
- [ ] SavedJobs endpoints - Log save/unsave actions

### recruiter/recruiter_jobs.go
- [ ] CreateRequisition - Log job creation (ActivityTypeJobCreate)
- [ ] UpdateJob - Log job updates with change tracking
- [ ] BulkUpdateJobStatus - Log bulk status changes
- [ ] BulkDeleteJobs - Log bulk deletions (audit-critical)
- [ ] DuplicateJob - Log job duplication
- [ ] GetCompanyJobs - Log recruiter job list access
- [ ] GetRequisitionsByStatus - Log status-based queries

### admin/admin_handler.go (and related billing_handler.go, report_handler.go)
- [ ] All user management functions - Log (ActivityTypeUserModeration)
- [ ] All job moderation functions - Log (ActivityTypeJobModeration)
- [ ] All billing management - Log financial transactions
- [ ] All report actions - Log (ActivityTypeReportHandle)

**CRITICAL: All admin actions must include:**
- Before/after values for data changes
- Reason for action (if applicable)
- Reference to the resource being modified
- Use ActivityTypeAdminLogin for admin access attempts

### billing/billing_handler.go
- [ ] UpgradeToP remium - Log (ActivityTypeSubscriptionChange)
- [ ] UpdateSubscriptionPlan - Log plan changes
- [ ] CancelSubscription - Log cancellations
- [ ] ProcessPayment - Log payment attempts (ActivityTypePaymentProcessed)
- [ ] GetBillingHistory - Log access to billing information

### tracker/tracker_handler.go
- [ ] UpdateStatus - Log application status updates
- [ ] GetMyApplications - Log application tracking access
- [ ] GenerateAIPrep - Log AI interview prep generation
- [ ] GetInterviewPrep - Log prep access

### dashboard/dashboard_handler.go
- [ ] GetDashboardMetrics - Log dashboard access
- [ ] GetJobMetrics - Log recruiter metrics access
- [ ] GetApplicationMetrics - Log application tracking access
- [ ] GetBillingMetrics - Log billing dashboard access

### mailer/mailer_handler.go
- [ ] SendTemplateEmail - Log email sends with template info
- [ ] ProcessEmailQueue - Log queue processing
- [ ] HandleEmailBounce - Log bounce handling

## Helper Functions

Add these helper functions to each handler file that doesn't have them:

```go
// Helper functions for logging
func strPtr(s string) *string {
    return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
    return &id
}

func intPtr(i int64) *int64 {
    return &i
}
```

## Security Best Practices

1. **Never log passwords or sensitive tokens**
2. **Always use parameterized queries to prevent SQL injection**
3. **Respect user privacy - don't log personal data unnecessarily**
4. **Use IP addresses and User-Agents for security events only**
5. **For admin actions, always record the reason and approver**
6. **Make sure role-based access control is enforced before logging**

## Database Optimization

The activity_logs and audit_logs tables have strategic indexes on:
- (user_id, created_at) - for user activity history
- (user_id, type) - for activity type filtering
- (type, status) - for aggregated reporting
- (status, retry_count) - for email delivery tracking

## Testing Checklist

After implementing logging in each handler:

- [ ] Verify LogActivity calls don't error
- [ ] Check that IP addresses are captured correctly
- [ ] Verify timestamps are accurate
- [ ] Confirm before/after values are logged for updates
- [ ] Test success and failure paths both log
- [ ] Verify no data leaks in error messages
- [ ] Check that admin actions include proper context
- [ ] Ensure goroutines for logging don't block main request

## Deployment Notes

1. Run database schema migration: `notifications.InitNotificationSchema()`
2. Ensure all handlers have notifications package imported
3. Test email delivery queue in production
4. Monitor activity_logs table growth and implement archival strategy
5. Configure quiet hours and notification preferences per user
6. Set up email template test

## Example: Complete Handler Implementation

```go
func UpdateMyProfile(c *gin.Context) {
    startTime := time.Now()
    userID, _ := c.Get("userID")
    userIDStr := fmt.Sprintf("%v", userID)
    
    var input ProfileUpdateInput
    if err := c.ShouldBindJSON(&input); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
        return
    }
    
    ctx := context.Background()
    
    // Log the update attempt
    go func() {
        logInput := notifications.LogActivityInput{
            UserID:       uuid.MustParse(userIDStr),
            Type:         notifications.ActivityTypeProfileUpdate,
            Status:       notifications.ActivityStatusPending,
            Description:  "Attempting to update profile information",
            IPAddress:    c.ClientIP(),
            UserAgent:    c.Request.UserAgent(),
            ResourceType: strPtr("profile"),
            ResourceID:   uuidPtr(uuid.MustParse(userIDStr)),
        }
        _ = notifications.LogActivity(ctx, logInput)
    }()
    
    // Perform database update
    _, err := config.DB.Exec(ctx, `
        UPDATE users SET full_name = $1, headline = $2, about = $3, updated_at = NOW()
        WHERE id = $4
    `, input.FullName, input.Headline, input.About, userIDStr)
    
    if err != nil {
        errMsg := fmt.Sprintf("Failed to update profile: %v", err)
        go func() {
            logInput := notifications.LogActivityInput{
                UserID:       uuid.MustParse(userIDStr),
                Type:         notifications.ActivityTypeProfileUpdate,
                Status:       notifications.ActivityStatusFailure,
                Description:  "Profile update failed",
                IPAddress:    c.ClientIP(),
                UserAgent:    c.Request.UserAgent(),
                ErrorMessage: &errMsg,
            }
            _ = notifications.LogActivity(ctx, logInput)
        }()
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update profile"})
        return
    }
    
    // Log success
    duration := time.Since(startTime).Milliseconds()
    go func() {
        logInput := notifications.LogActivityInput{
            UserID:       uuid.MustParse(userIDStr),
            Type:         notifications.ActivityTypeProfileUpdate,
            Status:       notifications.ActivityStatusSuccess,
            Description:  fmt.Sprintf("Profile updated: Name='%s', Headline='%s'", input.FullName, input.Headline),
            IPAddress:    c.ClientIP(),
            UserAgent:    c.Request.UserAgent(),
            ResourceType: strPtr("profile"),
            ResourceID:   uuidPtr(uuid.MustParse(userIDStr)),
            DurationMs:   &duration,
        }
        _ = notifications.LogActivity(ctx, logInput)
    }()
    
    c.JSON(http.StatusOK, gin.H{"success": true, "message": "Profile updated successfully"})
}
```

## Next Steps

1. **Priority 1:** Implement logging in recruiter/recruiter_jobs.go - most frequent operations
2. **Priority 2:** Implement logging in profile and network handlers - core social features
3. **Priority 3:** Implement logging in feed handler - engagement tracking
4. **Priority 4:** Implement logging in jobs handler - search analytics
5. **Priority 5:** Implement logging in admin handlers - compliance
6. **Priority 6:** Implement logging in billing handler - financial tracking
7. **Priority 7:** Implement logging in remaining handlers

## Support & Questions

For questions about:
- **Activity Types:** See activity_log_model.go
- **Notification System:** See notifications/INTEGRATION_GUIDE.go
- **Database Schema:** See notifications/notification_schema.go
- **API Endpoints:** See main.go notification routes (lines ~450)
