package admin

import (
	"context"
	"fmt"
	"net/http"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
)

// ============================================================================
// 1. ADMIN MIDDLEWARE (SECURITY)
// ============================================================================

// AdminAuth ensures only platform administrators can access these endpoints
func AdminAuth(c *gin.Context) {
	roleContext, exists := c.Get("userRole")
	if !exists || fmt.Sprintf("%v", roleContext) != "admin" {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Elevated privileges required: Admin access denied"})
		return
	}
	c.Next()
}

// ============================================================================
// 2. FETCH ALL SYSTEM JOBS (DATA GRID)
// ============================================================================

func GetSystemJobs(c *gin.Context) {
	query := `
		SELECT 
			id, 
			COALESCE(internal_id, 'SYS-000') AS internal_id, 
			COALESCE(title, 'Untitled') AS title, 
			COALESCE(department, 'General') AS department, 
			COALESCE(owner_name, 'System') AS owner_name, 
			COALESCE(status, 'Pending Approval') AS status, 
			COALESCE(compliance_json, '{"isCompliant": true, "issues": []}'::jsonb) AS compliance_json, 
			COALESCE(sync_json, '{"linkedin": "Pending", "indeed": "Pending", "internalBoard": "Pending"}'::jsonb) AS sync_json, 
			COALESCE(anomaly_score, 0) AS anomaly_score, 
			created_at, 
			COALESCE(deadline, created_at + INTERVAL '30 days') AS expires_at, 
			COALESCE(data_region, 'US-East') AS data_region, 
			COALESCE(last_audit_at, NOW()) AS last_audit_at
		FROM jobs
		ORDER BY created_at DESC
	`

	rows, err := config.DB.Query(context.Background(), query)
	if err != nil {
		fmt.Printf("[ADMIN DB ERROR] GetSystemJobs: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve system jobs"})
		return
	}
	defer rows.Close()

	var jobs []AdminSystemJob
	for rows.Next() {
		var j AdminSystemJob
		err := rows.Scan(
			&j.ID, &j.SystemReqId, &j.Title, &j.Department, &j.Owner, &j.Status,
			&j.Compliance, &j.ApiSync, &j.AnomalyScore, &j.CreatedAt,
			&j.ExpiresAt, &j.DataRegion, &j.LastAuditAt,
		)
		if err == nil {
			jobs = append(jobs, j)
		} else {
			fmt.Printf("[ADMIN SCAN ERROR]: %v\n", err)
		}
	}

	if jobs == nil {
		jobs = []AdminSystemJob{} // Return empty array instead of null for React
	}
	c.JSON(http.StatusOK, jobs)
}

// ============================================================================
// 3. EXECUTE BULK SYSTEM ACTIONS (RIBBON & DRAWER DANGER ZONE)
// ============================================================================

func ExecuteSystemAction(c *gin.Context) {
	var payload SystemActionPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid action payload structure"})
		return
	}

	if len(payload.JobIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No records selected for action"})
		return
	}

	ctx := context.Background()
	var query string
	var err error

	// Map the UI string commands to Database Actions
	switch payload.Action {
	case "Approve":
		// Force Approve overwrites compliance flags and publishes
		query = `UPDATE jobs SET status = 'Published', last_audit_at = NOW() WHERE id = ANY($1)`
		_, err = config.DB.Exec(ctx, query, payload.JobIDs)

	case "Quarantine":
		// Lock the job down entirely
		query = `UPDATE jobs SET status = 'Flagged', anomaly_score = 99, last_audit_at = NOW() WHERE id = ANY($1)`
		_, err = config.DB.Exec(ctx, query, payload.JobIDs)

	case "Purge":
		// Hard Delete (Danger Zone action)
		query = `DELETE FROM jobs WHERE id = ANY($1)`
		_, err = config.DB.Exec(ctx, query, payload.JobIDs)

	case "Force Retry API Sync":
		// Resets sync state to Pending so your background worker picks it up again
		query = `UPDATE jobs SET sync_json = '{"linkedin": "Pending", "indeed": "Pending", "internalBoard": "Pending"}'::jsonb WHERE id = ANY($1)`
		_, err = config.DB.Exec(ctx, query, payload.JobIDs)

	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unrecognized system command"})
		return
	}

	if err != nil {
		fmt.Printf("[ADMIN ACTION ERROR] %s failed: %v\n", payload.Action, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "System command execution failed"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": fmt.Sprintf("Executed [%s] on %d records successfully", payload.Action, len(payload.JobIDs)),
	})
}

// ============================================================================
// 4. UPDATE SYSTEM CONFIGURATION ("COMMIT STATE" IN DRAWER)
// ============================================================================

func UpdateSystemJobConfig(c *gin.Context) {
	jobID := c.Param("id")
	var payload JobConfigUpdatePayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid configuration parameters"})
		return
	}

	query := `
		UPDATE jobs 
		SET internal_id = $1, data_region = $2, owner_name = $3, last_audit_at = NOW()
		WHERE id = $4
	`

	res, err := config.DB.Exec(context.Background(), query,
		payload.SystemReqId, payload.DataRegion, payload.Owner, jobID,
	)

	if err != nil || res.RowsAffected() == 0 {
		fmt.Printf("[ADMIN CONFIG ERROR] Update failed for %s: %v\n", jobID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit system state changes"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "System configuration committed"})
}
