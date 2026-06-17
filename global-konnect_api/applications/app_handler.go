package applications

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
)

// ApplyForJob handles the formal submission processing pipeline with international visa logic
func ApplyForJob(c *gin.Context) {
	userID, _ := c.Get("userID")
	userIDStr := fmt.Sprintf("%v", userID)
	jobID := c.Param("id")

	// =========================================================================
	// 🐛 RAW PAYLOAD LOGGER
	// =========================================================================
	// 1. Read the raw bytes from the request
	bodyBytes, err := io.ReadAll(c.Request.Body)
	if err == nil {
		fmt.Println("================ INCOMING APPLICATION PAYLOAD ================")
		fmt.Printf("[RAW JSON]: %s\n", string(bodyBytes))
	} else {
		fmt.Printf("[BODY READ ERROR]: %v\n", err)
	}

	// 2. Restore the body so ShouldBindJSON can still read it!
	c.Request.Body = io.NopCloser(bytes.NewBuffer(bodyBytes))

	// 3. Attempt to bind to your struct
	var payload ApplicationPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		fmt.Printf("[STRUCT BINDING ERROR]: %v\n", err)
		fmt.Println("==============================================================")

		// Passing the exact error back to React temporarily so you can see it in the browser console too
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid payload: %v", err)})
		return
	}

	fmt.Printf("[SUCCESSFULLY PARSED STRUCT]: %+v\n", payload)
	fmt.Println("==============================================================")
	// =========================================================================

	ctx := context.Background()

	// 1. Fetch job specifics along with its visa sponsorship status
	var jobCompany, jobTitle string
	var offersSponsorship bool
	err = config.DB.QueryRow(ctx, "SELECT company, title, sponsorship FROM jobs WHERE id = $1", jobID).Scan(&jobCompany, &jobTitle, &offersSponsorship)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "This job position no longer accepts applications."})
		return
	}

	// 2. Open an isolated secure SQL transaction
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to initialize secure transaction block"})
		return
	}
	defer tx.Rollback(ctx)

	metadataBytes, _ := json.Marshal(payload)
	defaultDocs, _ := json.Marshal([]string{"Resume_Update.pdf"})

	// Appending application fee (0.00 for now) directly into the insert statement
	initialFee := 0.00

	// 3. Insert into job_applications table
	appQuery := `
       INSERT INTO job_applications (
          job_id, user_id, status, applied_at, updated_at, 
          match_score, notes, documents, metadata, application_fee_paid
       ) VALUES ($1, $2, 'Applied', NOW(), NOW(), 85, $3, $4, $5, $6)
       RETURNING id`

	// Craft custom baseline notes depending on visa selection choice
	customNotes := "Form processed via Advanced Search Dashboard."
	if offersSponsorship && payload.LeaveVisaToUs {
		customNotes = "International applicant requesting platform-managed visa processing support."
	}

	var applicationID string
	err = tx.QueryRow(ctx, appQuery, jobID, userIDStr, customNotes, defaultDocs, metadataBytes, initialFee).Scan(&applicationID)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "You have already submitted an active application for this role."})
		return
	}

	// 4. Seed descriptive timeline log history entries matching choices
	historyText := fmt.Sprintf("Application submitted for %s role at %s.", jobTitle, jobCompany)
	if offersSponsorship && payload.LeaveVisaToUs {
		historyText += " Platform visa concierge routing assigned."
	} else {
		historyText += " Regular processing path."
	}

	historyQuery := `
       INSERT INTO application_history (application_id, event_type, event_text, event_date) 
       VALUES ($1, 'system', $2, NOW())`

	_, err = tx.Exec(ctx, historyQuery, applicationID, historyText)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to initialize pipeline historic trail tracking"})
		return
	}

	// 5. Commit database transformations atomically
	if err = tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to persist core system frames"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":            true,
		"message":            "Application processed and routed successfully!",
		"applicationId":      applicationID,
		"visaSupportRouting": payload.LeaveVisaToUs,
		"feeCharged":         initialFee,
	})
}
