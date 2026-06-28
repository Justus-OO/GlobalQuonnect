package notifications

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// LogActivity creates an activity log entry
// SECURITY: Should be called internally with trusted data
// All user inputs must be validated before passing to this function
func LogActivity(ctx context.Context, input LogActivityInput) error {
	if input.UserID == uuid.Nil {
		return errors.New("user_id is required")
	}

	if input.IPAddress == "" {
		return errors.New("ip_address is required")
	}

	logID := uuid.New()

	var oldValues, newValues, metadata, errorMsg sql.NullString
	if input.OldValues != nil {
		oldValues = sql.NullString{String: *input.OldValues, Valid: true}
	}
	if input.NewValues != nil {
		newValues = sql.NullString{String: *input.NewValues, Valid: true}
	}
	if input.Metadata != nil {
		metadata = sql.NullString{String: *input.Metadata, Valid: true}
	}
	if input.ErrorMessage != nil {
		errorMsg = sql.NullString{String: *input.ErrorMessage, Valid: true}
	}

	query := `
		INSERT INTO activity_logs (
			id, user_id, type, status, description, ip_address, user_agent,
			resource_type, resource_id, old_values, new_values, metadata,
			error_message, duration_ms, created_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
	`

	_, err := config.DB.Exec(ctx, query,
		logID, input.UserID, string(input.Type), string(input.Status),
		input.Description, input.IPAddress, input.UserAgent,
		input.ResourceType, input.ResourceID, oldValues, newValues, metadata,
		errorMsg, input.DurationMs,
	)

	if err != nil {
		return fmt.Errorf("failed to log activity: %w", err)
	}

	return nil
}

// GetActivityLogs retrieves activity logs for a user or admin
// SECURITY: Admin can view all logs, users can only view their own
func GetActivityLogs(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	// Parse pagination and filtering
	limit := 50
	offset := 0
	if l := c.Query("limit"); l != "" {
		if val, err := strconv.Atoi(l); err == nil && val > 0 && val <= 500 {
			limit = val
		}
	}
	if o := c.Query("offset"); o != "" {
		if val, err := strconv.Atoi(o); err == nil && val >= 0 {
			offset = val
		}
	}

	ctx := context.Background()
	query := `
		SELECT id, user_id, type, status, description, ip_address, resource_type,
		       resource_id, created_at
		FROM activity_logs
		WHERE user_id = $1
	`
	var args []interface{}
	args = append(args, userID)

	// Apply filters
	if activityType := c.Query("type"); activityType != "" {
		query += ` AND type = $` + strconv.Itoa(len(args)+1)
		args = append(args, activityType)
	}

	if status := c.Query("status"); status != "" {
		query += ` AND status = $` + strconv.Itoa(len(args)+1)
		args = append(args, status)
	}

	if startDate := c.Query("startDate"); startDate != "" {
		if t, err := time.Parse("2006-01-02", startDate); err == nil {
			query += ` AND created_at >= $` + strconv.Itoa(len(args)+1)
			args = append(args, t)
		}
	}

	if endDate := c.Query("endDate"); endDate != "" {
		if t, err := time.Parse("2006-01-02", endDate); err == nil {
			query += ` AND created_at <= $` + strconv.Itoa(len(args)+1)
			args = append(args, t.Add(24*time.Hour))
		}
	}

	query += ` ORDER BY created_at DESC LIMIT $` + strconv.Itoa(len(args)+1) + ` OFFSET $` + strconv.Itoa(len(args)+2)
	args = append(args, limit, offset)

	rows, err := config.DB.Query(ctx, query, args...)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}
	defer rows.Close()

	var logs []ActivityLogResponse
	for rows.Next() {
		var log ActivityLog
		if err := rows.Scan(
			&log.ID, &log.UserID, &log.Type, &log.Status, &log.Description,
			&log.IPAddress, &log.ResourceType, &log.ResourceID, &log.CreatedAt,
		); err != nil {
			c.AbortWithError(http.StatusInternalServerError, err)
			return
		}

		response := ActivityLogResponse{
			ID:           log.ID,
			Type:         log.Type,
			Status:       log.Status,
			Description:  log.Description,
			ResourceType: log.ResourceType,
			ResourceID:   log.ResourceID,
			CreatedAt:    log.CreatedAt,
		}

		logs = append(logs, response)
	}

	// Get total count
	var total int
	countQuery := `SELECT COUNT(*) FROM activity_logs WHERE user_id = $1`
	if err := config.DB.QueryRow(ctx, countQuery, userID).Scan(&total); err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"logs":   logs,
		"total":  total,
		"limit":  limit,
		"offset": offset,
	})
}

// GetActivityDetails returns detailed information about a specific activity log
// SECURITY: Users can only view their own logs, admins can view all
func GetActivityDetails(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	activityID := c.Param("id")
	if activityID == "" {
		c.AbortWithError(http.StatusBadRequest, errors.New("activity id required"))
		return
	}

	ctx := context.Background()

	// Verify ownership
	var storedUserID uuid.UUID
	err := config.DB.QueryRow(ctx, `SELECT user_id FROM activity_logs WHERE id = $1`, activityID).Scan(&storedUserID)
	if err != nil {
		if err == pgx.ErrNoRows {
			c.AbortWithError(http.StatusNotFound, errors.New("activity not found"))
		} else {
			c.AbortWithError(http.StatusInternalServerError, err)
		}
		return
	}

	if storedUserID.String() != userID {
		// Check if user is admin
		userRole, _ := c.Get("userRole")
		if userRole != "admin" {
			c.AbortWithError(http.StatusForbidden, errors.New("cannot access other users' activity logs"))
			return
		}
	}

	var log ActivityLog
	err = config.DB.QueryRow(ctx, `
		SELECT id, user_id, type, status, description, ip_address, user_agent,
		       resource_type, resource_id, old_values, new_values, metadata,
		       error_message, duration_ms, created_at
		FROM activity_logs WHERE id = $1
	`, activityID).Scan(
		&log.ID, &log.UserID, &log.Type, &log.Status, &log.Description,
		&log.IPAddress, &log.UserAgent, &log.ResourceType, &log.ResourceID,
		&log.OldValues, &log.NewValues, &log.Metadata, &log.ErrorMessage,
		&log.DurationMs, &log.CreatedAt,
	)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, log)
}

// LogAuditAction creates an audit log entry for admin actions
// SECURITY: Only callable internally, should be called by admin handlers
func LogAuditAction(ctx context.Context, input LogAuditInput) error {
	if input.AdminUserID == uuid.Nil {
		return errors.New("admin_user_id is required")
	}

	if input.IPAddress == "" {
		return errors.New("ip_address is required")
	}

	auditID := uuid.New()

	var changes, targetUserID sql.NullString
	if input.Changes != nil {
		changes = sql.NullString{String: *input.Changes, Valid: true}
	}
	if input.TargetUserID != nil {
		targetUserID = sql.NullString{String: input.TargetUserID.String(), Valid: true}
	}

	query := `
		INSERT INTO audit_logs (
			id, admin_user_id, action_type, target_user_id, target_type,
			target_id, changes, reason, ip_address, status, created_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
	`

	_, err := config.DB.Exec(ctx, query,
		auditID, input.AdminUserID, input.ActionType, targetUserID,
		input.TargetType, input.TargetID, changes, input.Reason,
		input.IPAddress, string(input.Status),
	)

	if err != nil {
		return fmt.Errorf("failed to log audit action: %w", err)
	}

	return nil
}

// GetAuditLogs retrieves audit logs (admin only)
// SECURITY: Only admins can access this
func GetAuditLogs(c *gin.Context) {
	userRole, exists := c.Get("userRole")
	if !exists || userRole != "admin" {
		c.AbortWithError(http.StatusForbidden, errors.New("only admins can access audit logs"))
		return
	}

	limit := 100
	offset := 0
	if l := c.Query("limit"); l != "" {
		if val, err := strconv.Atoi(l); err == nil && val > 0 && val <= 1000 {
			limit = val
		}
	}
	if o := c.Query("offset"); o != "" {
		if val, err := strconv.Atoi(o); err == nil && val >= 0 {
			offset = val
		}
	}

	ctx := context.Background()
	query := `
		SELECT id, admin_user_id, action_type, target_user_id, target_type,
		       target_id, reason, status, created_at
		FROM audit_logs
	`
	var args []interface{}

	if actionType := c.Query("actionType"); actionType != "" {
		query += ` WHERE action_type = $` + strconv.Itoa(len(args)+1)
		args = append(args, actionType)
	}

	if status := c.Query("status"); status != "" {
		if len(args) > 0 {
			query += ` AND status = $` + strconv.Itoa(len(args)+1)
		} else {
			query += ` WHERE status = $` + strconv.Itoa(len(args)+1)
		}
		args = append(args, status)
	}

	query += ` ORDER BY created_at DESC LIMIT $` + strconv.Itoa(len(args)+1) + ` OFFSET $` + strconv.Itoa(len(args)+2)
	args = append(args, limit, offset)

	rows, err := config.DB.Query(ctx, query, args...)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}
	defer rows.Close()

	var logs []AuditLog
	for rows.Next() {
		var log AuditLog
		var targetUserID sql.NullString
		if err := rows.Scan(
			&log.ID, &log.AdminUserID, &log.ActionType, &targetUserID,
			&log.TargetType, &log.TargetID, &log.Reason, &log.Status, &log.CreatedAt,
		); err != nil {
			c.AbortWithError(http.StatusInternalServerError, err)
			return
		}

		if targetUserID.Valid {
			id, _ := uuid.Parse(targetUserID.String)
			log.TargetUserID = &id
		}

		logs = append(logs, log)
	}

	var total int
	countQuery := `SELECT COUNT(*) FROM audit_logs`
	if err := config.DB.QueryRow(ctx, countQuery).Scan(&total); err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"logs":   logs,
		"total":  total,
		"limit":  limit,
		"offset": offset,
	})
}

// GetActivitySummary provides statistics about user activities
// SECURITY: Users can only see their own summary, admins can see all
func GetActivitySummary(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	days := 30
	if d := c.Query("days"); d != "" {
		if val, err := strconv.Atoi(d); err == nil && val > 0 && val <= 365 {
			days = val
		}
	}

	ctx := context.Background()

	// Get total activities count
	var totalActivities int
	err := config.DB.QueryRow(ctx, `
		SELECT COUNT(*) FROM activity_logs
		WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '1 day' * $2
	`, userID, days).Scan(&totalActivities)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	// Get successful vs failed activities
	var successfulActions, failedActions int
	err = config.DB.QueryRow(ctx, `
		SELECT 
			SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END),
			SUM(CASE WHEN status = 'failure' THEN 1 ELSE 0 END)
		FROM activity_logs
		WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '1 day' * $2
	`, userID, days).Scan(&successfulActions, &failedActions)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	// Get top activities
	rows, err := config.DB.Query(ctx, `
		SELECT type, COUNT(*) as count
		FROM activity_logs
		WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '1 day' * $2
		GROUP BY type
		ORDER BY count DESC
		LIMIT 10
	`, userID, days)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}
	defer rows.Close()

	topActivities := make(map[string]int)
	for rows.Next() {
		var actType string
		var count int
		if err := rows.Scan(&actType, &count); err != nil {
			continue
		}
		topActivities[actType] = count
	}

	c.JSON(http.StatusOK, gin.H{
		"totalActivities":   totalActivities,
		"successfulActions": successfulActions,
		"failedActions":     failedActions,
		"topActivities":     topActivities,
		"period_days":       days,
	})
}

// LogActivityMiddleware is a middleware to automatically log activities
// This should be attached to routes you want to track
func LogActivityMiddleware(activityType ActivityType) gin.HandlerFunc {
	return func(c *gin.Context) {
		startTime := time.Now()
		userID, _ := c.Get("userID")
		ipAddress := c.ClientIP()
		userAgent := c.Request.UserAgent()

		c.Next()

		// Determine success/failure based on status code
		status := ActivityStatusSuccess
		if c.Writer.Status() >= 400 {
			status = ActivityStatusFailure
		}

		// Extract error message if present
		var errorMsg *string
		if len(c.Errors) > 0 {
			msg := c.Errors.Last().Error()
			errorMsg = &msg
		}

		duration := time.Since(startTime).Milliseconds()

		input := LogActivityInput{
			UserID:       userID.(uuid.UUID),
			Type:         activityType,
			Status:       status,
			Description:  fmt.Sprintf("%s %s", c.Request.Method, c.Request.URL.Path),
			IPAddress:    ipAddress,
			UserAgent:    userAgent,
			ErrorMessage: errorMsg,
			DurationMs:   &duration,
		}

		ctx := context.Background()
		_ = LogActivity(ctx, input) // Log but don't fail the request if logging fails
	}
}
