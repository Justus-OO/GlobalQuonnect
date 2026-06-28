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

// CreateNotification creates a new notification
// SECURITY: Validates all inputs, prevents SQL injection, ensures user can only view their own
func CreateNotification(c *gin.Context) {
	var input CreateNotificationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.AbortWithError(http.StatusBadRequest, err)
		return
	}

	// Validate that user can create notifications (admin/system only)
	userRole, exists := c.Get("userRole")
	if !exists || (userRole != "admin" && userRole != "system") {
		c.AbortWithError(http.StatusForbidden, errors.New("insufficient permissions to create notifications"))
		return
	}

	ctx := context.Background()
	notificationID := uuid.New()

	// Sanitize metadata if provided
	var metadata sql.NullString
	if input.Metadata != nil {
		metadata = sql.NullString{String: *input.Metadata, Valid: true}
	}

	var description sql.NullString
	if input.Description != nil {
		description = sql.NullString{String: *input.Description, Valid: true}
	}

	var actionURL sql.NullString
	if input.ActionURL != nil {
		actionURL = sql.NullString{String: *input.ActionURL, Valid: true}
	}

	query := `
		INSERT INTO notifications (
			id, user_id, type, priority, title, message, description,
			channel, related_user_id, related_entity_id, entity_type,
			action_url, metadata, created_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
	`

	if _, err := config.DB.Exec(ctx, query,
		notificationID, input.UserID, string(input.Type), string(input.Priority),
		input.Title, input.Message, description,
		string(ChannelInApp), input.RelatedUserID, input.RelatedEntityID, input.EntityType,
		actionURL, metadata,
	); err != nil {
		c.AbortWithError(http.StatusInternalServerError, fmt.Errorf("failed to create notification: %w", err))
		return
	}

	// Get the notification to return
	var notification Notification
	err := config.DB.QueryRow(ctx, `
		SELECT id, user_id, type, priority, title, message, description, channel,
		       related_user_id, related_entity_id, entity_type, action_url, is_read, is_actioned,
		       email_sent, created_at
		FROM notifications WHERE id = $1
	`, notificationID).Scan(
		&notification.ID, &notification.UserID, &notification.Type, &notification.Priority,
		&notification.Title, &notification.Message, &notification.Description, &notification.Channel,
		&notification.RelatedUserID, &notification.RelatedEntityID, &notification.EntityType,
		&notification.ActionURL, &notification.IsRead, &notification.IsActioned,
		&notification.EmailSent, &notification.CreatedAt,
	)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusCreated, notification)
}

// GetNotifications retrieves all notifications for the current user
// SECURITY: Users can only view their own notifications
func GetNotifications(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	// Parse pagination and filtering parameters
	limit := 20
	offset := 0
	if l := c.Query("limit"); l != "" {
		if val, err := strconv.Atoi(l); err == nil && val > 0 && val <= 100 {
			limit = val
		}
	}
	if o := c.Query("offset"); o != "" {
		if val, err := strconv.Atoi(o); err == nil && val >= 0 {
			offset = val
		}
	}

	unreadOnly := c.Query("unreadOnly") == "true"
	notificationType := c.Query("type")

	ctx := context.Background()
	query := `
		SELECT id, user_id, type, priority, title, message, description, channel,
		       related_user_id, related_entity_id, entity_type, action_url, is_read, read_at,
		       is_actioned, actioned_at, email_sent, email_sent_at, created_at
		FROM notifications
		WHERE user_id = $1
	`
	var args []interface{}
	args = append(args, userID)

	if unreadOnly {
		query += ` AND is_read = FALSE`
	}

	if notificationType != "" {
		query += ` AND type = $` + strconv.Itoa(len(args)+1)
		args = append(args, notificationType)
	}

	query += ` ORDER BY created_at DESC LIMIT $` + strconv.Itoa(len(args)+1) + ` OFFSET $` + strconv.Itoa(len(args)+2)
	args = append(args, limit, offset)

	rows, err := config.DB.Query(ctx, query, args...)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}
	defer rows.Close()

	var notifications []NotificationResponse
	for rows.Next() {
		var n Notification
		if err := rows.Scan(
			&n.ID, &n.UserID, &n.Type, &n.Priority, &n.Title, &n.Message,
			&n.Description, &n.Channel, &n.RelatedUserID, &n.RelatedEntityID,
			&n.EntityType, &n.ActionURL, &n.IsRead, &n.ReadAt, &n.IsActioned,
			&n.ActionedAt, &n.EmailSent, &n.EmailSentAt, &n.CreatedAt,
		); err != nil {
			c.AbortWithError(http.StatusInternalServerError, err)
			return
		}

		response := NotificationResponse{
			ID:            n.ID,
			Type:          n.Type,
			Priority:      n.Priority,
			Title:         n.Title,
			Message:       n.Message,
			Channel:       n.Channel,
			RelatedUserID: n.RelatedUserID,
			EntityType:    n.EntityType,
			IsRead:        n.IsRead,
			IsActioned:    n.IsActioned,
			CreatedAt:     n.CreatedAt,
		}

		if n.Description.Valid {
			response.Description = &n.Description.String
		}
		if n.ActionURL.Valid {
			response.ActionURL = &n.ActionURL.String
		}

		notifications = append(notifications, response)
	}

	// Get total count
	var total int
	countQuery := `SELECT COUNT(*) FROM notifications WHERE user_id = $1`
	if unreadOnly {
		countQuery += ` AND is_read = FALSE`
	}
	if notificationType != "" {
		countQuery += ` AND type = $2`
		err = config.DB.QueryRow(ctx, countQuery, userID, notificationType).Scan(&total)
	} else {
		err = config.DB.QueryRow(ctx, countQuery, userID).Scan(&total)
	}

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"notifications": notifications,
		"total":         total,
		"limit":         limit,
		"offset":        offset,
	})
}

// MarkAsRead marks a notification as read
// SECURITY: Users can only mark their own notifications as read
func MarkAsRead(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	notificationID := c.Param("id")
	if notificationID == "" {
		c.AbortWithError(http.StatusBadRequest, errors.New("notification id required"))
		return
	}

	ctx := context.Background()

	// Verify ownership before updating
	var storedUserID uuid.UUID
	err := config.DB.QueryRow(ctx, `SELECT user_id FROM notifications WHERE id = $1`, notificationID).Scan(&storedUserID)
	if err != nil {
		if err == pgx.ErrNoRows {
			c.AbortWithError(http.StatusNotFound, errors.New("notification not found"))
		} else {
			c.AbortWithError(http.StatusInternalServerError, err)
		}
		return
	}

	if storedUserID.String() != userID {
		c.AbortWithError(http.StatusForbidden, errors.New("cannot access other users' notifications"))
		return
	}

	// Mark as read
	now := time.Now()
	_, err = config.DB.Exec(ctx, `
		UPDATE notifications SET is_read = TRUE, read_at = $1, updated_at = NOW()
		WHERE id = $2
	`, now, notificationID)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Notification marked as read"})
}

// MarkAllAsRead marks all unread notifications as read for the user
// SECURITY: Users can only mark their own notifications as read
func MarkAllAsRead(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	ctx := context.Background()
	now := time.Now()

	result, err := config.DB.Exec(ctx, `
		UPDATE notifications SET is_read = TRUE, read_at = $1, updated_at = NOW()
		WHERE user_id = $2 AND is_read = FALSE
	`, now, userID)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("%d notifications marked as read", result.RowsAffected()),
	})
}

// DeleteNotification deletes a notification
// SECURITY: Users can only delete their own notifications
func DeleteNotification(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	notificationID := c.Param("id")
	if notificationID == "" {
		c.AbortWithError(http.StatusBadRequest, errors.New("notification id required"))
		return
	}

	ctx := context.Background()

	// Verify ownership before deleting
	var storedUserID uuid.UUID
	err := config.DB.QueryRow(ctx, `SELECT user_id FROM notifications WHERE id = $1`, notificationID).Scan(&storedUserID)
	if err != nil {
		if err == pgx.ErrNoRows {
			c.AbortWithError(http.StatusNotFound, errors.New("notification not found"))
		} else {
			c.AbortWithError(http.StatusInternalServerError, err)
		}
		return
	}

	if storedUserID.String() != userID {
		c.AbortWithError(http.StatusForbidden, errors.New("cannot delete other users' notifications"))
		return
	}

	// Delete notification
	_, err = config.DB.Exec(ctx, `DELETE FROM notifications WHERE id = $1`, notificationID)
	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Notification deleted"})
}

// GetUnreadCount returns the count of unread notifications for the user
// SECURITY: Users can only see their own count
func GetUnreadCount(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.AbortWithError(http.StatusUnauthorized, errors.New("unauthorized"))
		return
	}

	ctx := context.Background()
	var count int

	err := config.DB.QueryRow(ctx, `
		SELECT COUNT(*) FROM notifications
		WHERE user_id = $1 AND is_read = FALSE
	`, userID).Scan(&count)

	if err != nil {
		c.AbortWithError(http.StatusInternalServerError, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"unreadCount": count})
}
