package admin

import (
	"context"
	"crypto/rand"
	"encoding/csv"
	"encoding/hex"
	"errors"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/mailer"
	"global-konnect-api/notifications"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

func InitAdminSchema() error {
	_, err := config.DB.Exec(context.Background(), `
		CREATE TABLE IF NOT EXISTS admin_user_controls (
			user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
			status TEXT NOT NULL DEFAULT 'Active',
			phone TEXT NOT NULL DEFAULT '',
			location TEXT NOT NULL DEFAULT '',
			sessions_revoked_at TIMESTAMPTZ,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`)
	if err != nil {
		return fmt.Errorf("failed to initialize admin user controls: %w", err)
	}

	_, err = config.DB.Exec(context.Background(), `
		CREATE TABLE IF NOT EXISTS admin_reports (
			id UUID PRIMARY KEY,
			name TEXT NOT NULL,
			type TEXT NOT NULL,
			format TEXT NOT NULL,
			generated_by UUID REFERENCES users(id) ON DELETE SET NULL,
			status TEXT NOT NULL DEFAULT 'Ready',
			size_bytes BIGINT NOT NULL DEFAULT 0,
			parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
			error_message TEXT NOT NULL DEFAULT '',
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`)
	if err != nil {
		return fmt.Errorf("failed to initialize admin reports: %w", err)
	}

	_, err = config.DB.Exec(context.Background(), `
		CREATE TABLE IF NOT EXISTS admin_billing_transactions (
			id UUID PRIMARY KEY,
			gateway_id TEXT NOT NULL DEFAULT '',
			user_id UUID REFERENCES users(id) ON DELETE SET NULL,
			company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
			amount_cents BIGINT NOT NULL DEFAULT 0,
			currency TEXT NOT NULL DEFAULT 'USD',
			method TEXT NOT NULL DEFAULT 'Stripe',
			status TEXT NOT NULL DEFAULT 'Pending',
			category TEXT NOT NULL DEFAULT 'SaaS License',
			description TEXT NOT NULL DEFAULT '',
			raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
			refunded_at TIMESTAMPTZ,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`)
	if err != nil {
		return fmt.Errorf("failed to initialize admin billing transactions: %w", err)
	}

	_, err = config.DB.Exec(context.Background(), `
		CREATE TABLE IF NOT EXISTS admin_pricing_plans (
			id UUID PRIMARY KEY,
			name TEXT NOT NULL UNIQUE,
			price_cents BIGINT NOT NULL DEFAULT 0,
			currency TEXT NOT NULL DEFAULT 'USD',
			billing_interval TEXT NOT NULL DEFAULT 'monthly',
			job_limit INTEGER,
			ai_token_limit INTEGER NOT NULL DEFAULT 0,
			features JSONB NOT NULL DEFAULT '[]'::jsonb,
			is_popular BOOLEAN NOT NULL DEFAULT false,
			is_active BOOLEAN NOT NULL DEFAULT true,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`)
	if err != nil {
		return fmt.Errorf("failed to initialize admin pricing plans: %w", err)
	}

	_, err = config.DB.Exec(context.Background(), `
		CREATE TABLE IF NOT EXISTS admin_gateway_events (
			id UUID PRIMARY KEY,
			gateway TEXT NOT NULL,
			event_type TEXT NOT NULL,
			status_code INTEGER NOT NULL DEFAULT 200,
			payload JSONB NOT NULL DEFAULT '{}'::jsonb,
			processed BOOLEAN NOT NULL DEFAULT false,
			error_message TEXT NOT NULL DEFAULT '',
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`)
	if err != nil {
		return fmt.Errorf("failed to initialize admin gateway events: %w", err)
	}

	_, err = config.DB.Exec(context.Background(), `
		CREATE TABLE IF NOT EXISTS admin_subscription_audit (
			id UUID PRIMARY KEY,
			company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
			action TEXT NOT NULL,
			actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
			details JSONB NOT NULL DEFAULT '{}'::jsonb,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)
	`)
	if err != nil {
		return fmt.Errorf("failed to initialize admin subscription audit: %w", err)
	}

	if err := seedDefaultPricingPlans(); err != nil {
		return err
	}

	return nil
}

func ListUsers(c *gin.Context) {
	// Log admin access
	adminID, _ := c.Get("userID")
	adminIDStr := fmt.Sprintf("%v", adminID)
	go func() {
		if adminID != nil && adminIDStr != "<nil>" {
			logInput := notifications.LogActivityInput{
				UserID:      uuid.MustParse(adminIDStr),
				Type:        notifications.ActivityTypeAdminLogin,
				Status:      notifications.ActivityStatusSuccess,
				Description: "Accessed user management list",
				IPAddress:   c.ClientIP(),
				UserAgent:   c.Request.UserAgent(),
			}
			_ = notifications.LogActivity(context.Background(), logInput)
		}
	}()

	search := strings.TrimSpace(c.Query("search"))
	roleFilter := strings.TrimSpace(c.Query("role"))
	statusFilter := strings.TrimSpace(c.Query("status"))

	whereParts := []string{"1=1"}
	args := []interface{}{}
	nextArg := 1

	if search != "" {
		whereParts = append(whereParts, fmt.Sprintf("(u.full_name ILIKE $%d OR u.email ILIKE $%d OR u.id::text ILIKE $%d)", nextArg, nextArg, nextArg))
		args = append(args, "%"+search+"%")
		nextArg++
	}

	if roleFilter != "" && !strings.EqualFold(roleFilter, "All") {
		dbRole, err := uiRoleToDB(UserRole(roleFilter))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid role filter"})
			return
		}
		whereParts = append(whereParts, fmt.Sprintf("LOWER(u.role) = $%d", nextArg))
		args = append(args, dbRole)
		nextArg++
	}

	statusExpression := "COALESCE(auc.status, CASE WHEN COALESCE(u.is_email_verified, false) THEN 'Active' ELSE 'Pending' END)"
	if statusFilter != "" && !strings.EqualFold(statusFilter, "All") {
		if !validStatus(UserStatus(statusFilter)) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status filter"})
			return
		}
		whereParts = append(whereParts, fmt.Sprintf("%s = $%d", statusExpression, nextArg))
		args = append(args, statusFilter)
		nextArg++
	}

	query := fmt.Sprintf(`
		SELECT
			u.id::text,
			COALESCE(u.full_name, ''),
			u.email,
			LOWER(u.role),
			%s AS status,
			COALESCE(NULLIF(auc.location, ''), up.location, ''),
			TO_CHAR(u.created_at, 'YYYY-MM-DD') AS join_date,
			COALESCE(TO_CHAR(u.updated_at, 'Mon DD, YYYY'), 'Never') AS last_login,
			COALESCE(auc.phone, '') AS phone,
			COALESCE(app_counts.applications, 0) AS applications,
			COALESCE(job_counts.jobs_posted, 0) AS jobs_posted
		FROM users u
		LEFT JOIN admin_user_controls auc ON auc.user_id = u.id
		LEFT JOIN user_profiles up ON up.user_id = u.id
		LEFT JOIN (
			SELECT user_id, COUNT(*)::int AS applications
			FROM job_applications
			GROUP BY user_id
		) app_counts ON app_counts.user_id = u.id
		LEFT JOIN (
			SELECT recruiter_id, COUNT(*)::int AS jobs_posted
			FROM jobs
			GROUP BY recruiter_id
		) job_counts ON job_counts.recruiter_id = u.id
		WHERE %s
		ORDER BY u.created_at DESC
		LIMIT 250
	`, statusExpression, strings.Join(whereParts, " AND "))

	rows, err := config.DB.Query(context.Background(), query, args...)
	if err != nil {
		fmt.Printf("[ADMIN USERS LIST ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load users"})
		return
	}
	defer rows.Close()

	users := []AdminUser{}
	for rows.Next() {
		var user AdminUser
		var dbRole string
		var applications, jobsPosted int
		if err := rows.Scan(
			&user.ID,
			&user.Name,
			&user.Email,
			&dbRole,
			&user.Status,
			&user.Location,
			&user.JoinDate,
			&user.LastLogin,
			&user.Phone,
			&applications,
			&jobsPosted,
		); err != nil {
			fmt.Printf("[ADMIN USERS SCAN ERROR] %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load users"})
			return
		}

		user.Role = dbRoleToUI(dbRole)
		user.Stats = AdminUserStats{AIGenerations: 0}
		if user.Role == UserRoleCandidate {
			user.Stats.Applications = &applications
		}
		if user.Role == UserRoleEmployer {
			user.Stats.JobsPosted = &jobsPosted
		}
		users = append(users, user)
	}
	if err := rows.Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load users"})
		return
	}

	c.JSON(http.StatusOK, AdminUsersResponse{
		Users:   users,
		Metrics: buildMetrics(users),
		Filters: map[string]string{
			"search": search,
			"role":   roleFilter,
			"status": statusFilter,
		},
	})
}

func ExportUsersCSV(c *gin.Context) {
	statusExpression := "COALESCE(auc.status, CASE WHEN COALESCE(u.is_email_verified, false) THEN 'Active' ELSE 'Pending' END)"
	query := fmt.Sprintf(`
		SELECT
			u.id::text,
			COALESCE(u.full_name, ''),
			u.email,
			LOWER(u.role),
			%s AS status,
			COALESCE(NULLIF(auc.location, ''), up.location, ''),
			TO_CHAR(u.created_at, 'YYYY-MM-DD') AS join_date,
			COALESCE(TO_CHAR(u.updated_at, 'Mon DD, YYYY'), 'Never') AS last_login,
			COALESCE(auc.phone, '') AS phone
		FROM users u
		LEFT JOIN admin_user_controls auc ON auc.user_id = u.id
		LEFT JOIN user_profiles up ON up.user_id = u.id
		ORDER BY u.created_at DESC
	`, statusExpression)

	rows, err := config.DB.Query(context.Background(), query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to export users"})
		return
	}
	defer rows.Close()

	c.Header("Content-Type", "text/csv")
	c.Header("Content-Disposition", `attachment; filename="globalkonnect-users.csv"`)

	writer := csv.NewWriter(c.Writer)
	defer writer.Flush()

	_ = writer.Write([]string{"ID", "Name", "Email", "Role", "Status", "Location", "Join Date", "Last Login", "Phone"})
	for rows.Next() {
		var id, name, email, dbRole, status, location, joinDate, lastLogin, phone string
		if err := rows.Scan(&id, &name, &email, &dbRole, &status, &location, &joinDate, &lastLogin, &phone); err != nil {
			return
		}

		_ = writer.Write([]string{
			id,
			name,
			email,
			string(dbRoleToUI(dbRole)),
			status,
			location,
			joinDate,
			lastLogin,
			phone,
		})
	}
}

func CreateUser(c *gin.Context) {
	var input CreateAdminUserInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Name, email, and role are required"})
		return
	}

	dbRole, err := uiRoleToDB(input.Role)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid role"})
		return
	}

	resetToken := randomToken()
	if resetToken == "" {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create invite token"})
		return
	}
	expiresAt := time.Now().Add(24 * time.Hour)

	ctx := context.Background()
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start user creation"})
		return
	}
	defer tx.Rollback(ctx)

	var userID string
	err = tx.QueryRow(ctx, `
		INSERT INTO users (email, full_name, role, provider, is_email_verified, reset_password_token, reset_password_expires)
		VALUES ($1, $2, $3, 'local', false, $4, $5)
		RETURNING id
	`, strings.TrimSpace(input.Email), strings.TrimSpace(input.Name), dbRole, resetToken, expiresAt).Scan(&userID)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "User already exists or could not be created"})
		return
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO admin_user_controls (user_id, status, phone, location)
		VALUES ($1, 'Pending', $2, $3)
		ON CONFLICT (user_id) DO UPDATE SET
			status = EXCLUDED.status,
			phone = EXCLUDED.phone,
			location = EXCLUDED.location,
			updated_at = NOW()
	`, userID, strings.TrimSpace(input.Phone), strings.TrimSpace(input.Location)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save admin user details"})
		return
	}

	if err := tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
	}

	go sendAdminInvite(input.Email, input.Name, resetToken)

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"id":      userID,
		"message": "User created and invite queued",
	})
}

func UpdateUser(c *gin.Context) {
	userID := c.Param("id")

	var input UpdateAdminUserInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user update payload"})
		return
	}

	ctx := context.Background()
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start update"})
		return
	}
	defer tx.Rollback(ctx)

	if input.Name != nil || input.Email != nil || input.Role != nil {
		setParts := []string{}
		args := []interface{}{}
		nextArg := 1

		if input.Name != nil {
			setParts = append(setParts, fmt.Sprintf("full_name = $%d", nextArg))
			args = append(args, strings.TrimSpace(*input.Name))
			nextArg++
		}
		if input.Email != nil {
			setParts = append(setParts, fmt.Sprintf("email = $%d", nextArg))
			args = append(args, strings.TrimSpace(*input.Email))
			nextArg++
		}
		if input.Role != nil {
			dbRole, err := uiRoleToDB(*input.Role)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid role"})
				return
			}
			setParts = append(setParts, fmt.Sprintf("role = $%d", nextArg))
			args = append(args, dbRole)
			nextArg++
		}

		args = append(args, userID)
		query := fmt.Sprintf("UPDATE users SET %s, updated_at = NOW() WHERE id = $%d", strings.Join(setParts, ", "), nextArg)
		res, err := tx.Exec(ctx, query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user account"})
			return
		}
		if res.RowsAffected() == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
	}

	if input.Status != nil || input.Phone != nil || input.Location != nil {
		status := UserStatusActive
		if input.Status != nil {
			if !validStatus(*input.Status) {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status"})
				return
			}
			status = *input.Status
		}

		phone := ""
		if input.Phone != nil {
			phone = strings.TrimSpace(*input.Phone)
		}
		location := ""
		if input.Location != nil {
			location = strings.TrimSpace(*input.Location)
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO admin_user_controls (user_id, status, phone, location)
			VALUES ($1, $2, $3, $4)
			ON CONFLICT (user_id) DO UPDATE SET
				status = CASE WHEN $5 THEN EXCLUDED.status ELSE admin_user_controls.status END,
				phone = CASE WHEN $6 THEN EXCLUDED.phone ELSE admin_user_controls.phone END,
				location = CASE WHEN $7 THEN EXCLUDED.location ELSE admin_user_controls.location END,
				updated_at = NOW()
		`, userID, status, phone, location, input.Status != nil, input.Phone != nil, input.Location != nil); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user controls"})
			return
		}
	}

	if err := tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save user update"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "User updated"})
}

func SetUserStatus(c *gin.Context) {
	userID := c.Param("id")
	var input struct {
		Status UserStatus `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil || !validStatus(input.Status) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Valid status is required"})
		return
	}

	if err := upsertUserStatus(context.Background(), userID, input.Status); err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, pgx.ErrNoRows) {
			status = http.StatusNotFound
		}
		c.JSON(status, gin.H{"error": "Failed to update user status"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "status": input.Status})
}

func DeleteUser(c *gin.Context) {
	userID := c.Param("id")
	adminID, _ := c.Get("userID")
	adminIDStr := fmt.Sprintf("%v", adminID)

	// Log user deletion
	go func() {
		if adminID != nil && adminIDStr != "<nil>" {
			logInput := notifications.LogActivityInput{
				UserID:      uuid.MustParse(adminIDStr),
				Type:        notifications.ActivityTypeUserModeration,
				Status:      notifications.ActivityStatusPending,
				Description: fmt.Sprintf("Attempting to delete user: %s", userID),
				IPAddress:   c.ClientIP(),
				UserAgent:   c.Request.UserAgent(),
			}
			_ = notifications.LogActivity(context.Background(), logInput)
		}
	}()

	res, err := config.DB.Exec(context.Background(), "DELETE FROM users WHERE id = $1", userID)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "User could not be deleted because related records still exist"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "User deleted"})
}

func BulkUserAction(c *gin.Context) {
	var input BulkUserActionInput
	if err := c.ShouldBindJSON(&input); err != nil || len(input.IDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "User IDs and action are required"})
		return
	}

	switch strings.ToLower(strings.TrimSpace(input.Action)) {
	case "suspend":
		if err := bulkSetStatus(context.Background(), input.IDs, UserStatusSuspended); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to suspend users"})
			return
		}
	case "activate", "unsuspend":
		if err := bulkSetStatus(context.Background(), input.IDs, UserStatusActive); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to activate users"})
			return
		}
	case "delete":
		if _, err := config.DB.Exec(context.Background(), "DELETE FROM users WHERE id = ANY($1)", input.IDs); err != nil {
			c.JSON(http.StatusConflict, gin.H{"error": "One or more users could not be deleted because related records still exist"})
			return
		}
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unsupported bulk action"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Bulk action completed"})
}

func SendPasswordReset(c *gin.Context) {
	userID := c.Param("id")
	resetToken := randomToken()
	if resetToken == "" {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create reset token"})
		return
	}

	var email, fullName string
	err := config.DB.QueryRow(context.Background(), `
		UPDATE users
		SET reset_password_token = $1, reset_password_expires = $2, updated_at = NOW()
		WHERE id = $3 AND provider = 'local'
		RETURNING email, full_name
	`, resetToken, time.Now().Add(time.Hour), userID).Scan(&email, &fullName)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Local user not found"})
		return
	}

	go sendAdminInvite(email, fullName, resetToken)

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Password reset queued"})
}

func ForceLogout(c *gin.Context) {
	userID := c.Param("id")
	res, err := config.DB.Exec(context.Background(), `
		INSERT INTO admin_user_controls (user_id, sessions_revoked_at)
		VALUES ($1, NOW())
		ON CONFLICT (user_id) DO UPDATE SET sessions_revoked_at = NOW(), updated_at = NOW()
	`, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to revoke sessions"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Sessions marked for revocation"})
}

func upsertUserStatus(ctx context.Context, userID string, status UserStatus) error {
	tag, err := config.DB.Exec(ctx, `
		INSERT INTO admin_user_controls (user_id, status)
		VALUES ($1, $2)
		ON CONFLICT (user_id) DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()
	`, userID, status)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}
	return nil
}

func bulkSetStatus(ctx context.Context, ids []string, status UserStatus) error {
	_, err := config.DB.Exec(ctx, `
		INSERT INTO admin_user_controls (user_id, status)
		SELECT id, $2 FROM users WHERE id = ANY($1)
		ON CONFLICT (user_id) DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()
	`, ids, status)
	return err
}

func buildMetrics(users []AdminUser) AdminUsersMetrics {
	var metrics AdminUsersMetrics
	metrics.Total = len(users)
	for _, user := range users {
		switch user.Role {
		case UserRoleCandidate:
			metrics.Candidates++
		case UserRoleEmployer:
			metrics.Employers++
		}
		if user.Status == UserStatusSuspended {
			metrics.Suspended++
		}
	}
	return metrics
}

func uiRoleToDB(role UserRole) (string, error) {
	switch role {
	case UserRoleCandidate:
		return "seeker", nil
	case UserRoleEmployer:
		return "recruiter", nil
	case UserRoleAdmin:
		return "admin", nil
	default:
		return "", fmt.Errorf("unsupported role %q", role)
	}
}

func dbRoleToUI(role string) UserRole {
	switch strings.ToLower(role) {
	case "recruiter", "employer":
		return UserRoleEmployer
	case "admin":
		return UserRoleAdmin
	default:
		return UserRoleCandidate
	}
}

func validStatus(status UserStatus) bool {
	return status == UserStatusActive || status == UserStatusPending || status == UserStatusSuspended
}

func randomToken() string {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return ""
	}
	return hex.EncodeToString(bytes)
}

func sendAdminInvite(email, fullName, token string) {
	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "http://localhost:5173"
	}

	templateData := map[string]interface{}{
		"FullName":   fullName,
		"Email":      email,
		"ResetToken": token,
		"ResetLink":  fmt.Sprintf("%s/reset-password?token=%s", frontendURL, token),
	}

	if err := mailer.SendTemplateEmail([]string{email}, "password_reset", templateData); err != nil {
		fmt.Printf("[ADMIN MAILER ERROR] Failed to send invite/reset to %s: %v\n", email, err)
	}
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
