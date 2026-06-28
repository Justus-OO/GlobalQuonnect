package applications

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/mailer"
	"global-konnect-api/notifications"
	"global-konnect-api/storage"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func ApplyForJob(c *gin.Context) {
	startTime := time.Now()
	userIDContext, exists := c.Get("userID")
	if !exists || userIDContext == nil {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userID := userIDContext.(string)
	userIDStr := fmt.Sprintf("%v", userID)
	jobID := c.Param("id")

	ctx := context.Background()

	// Log application attempt
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userID),
			Type:         notifications.ActivityTypeJobApply,
			Status:       notifications.ActivityStatusPending,
			Description:  fmt.Sprintf("Attempting to apply for job: %s", jobID),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("job"),
			ResourceID:   uuidPtr(uuid.MustParse(jobID)),
		}
		_ = notifications.LogActivity(ctx, logInput)
	}()

	// 1. Fetch Job and User Details (Ultra Null-Safe to prevent 404s)
	var jobCompany, jobTitle, appMethod, applyTarget string
	var offersSponsorship bool

	err := config.DB.QueryRow(ctx, `
		SELECT 
			COALESCE(company, 'Confidential Company'), 
			COALESCE(title, 'Untitled Role'), 
			COALESCE(sponsorship, false), 
			COALESCE(application_method, 'INTERNAL'), 
			COALESCE(apply_target, '') 
		FROM jobs WHERE id = $1`, jobID).Scan(&jobCompany, &jobTitle, &offersSponsorship, &appMethod, &applyTarget)

	if err != nil {
		fmt.Printf("[DB ERROR] Job Fetch Failed in Apply: %v\n", err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
		return
	}

	var applicantName string
	config.DB.QueryRow(ctx, "SELECT COALESCE(full_name, 'Candidate') FROM users WHERE id = $1", userIDStr).Scan(&applicantName)

	// 2. Prevent Double Applications
	var hasApplied bool
	config.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM job_applications WHERE job_id=$1 AND user_id=$2)", jobID, userIDStr).Scan(&hasApplied)
	if hasApplied {
		errMsg := "Already applied to this job"
		go func() {
			logInput := notifications.LogActivityInput{
				UserID:       uuid.MustParse(userID),
				Type:         notifications.ActivityTypeJobApply,
				Status:       notifications.ActivityStatusFailure,
				Description:  errMsg,
				IPAddress:    c.ClientIP(),
				UserAgent:    c.Request.UserAgent(),
				ErrorMessage: &errMsg,
			}
			_ = notifications.LogActivity(ctx, logInput)
		}()
		c.JSON(http.StatusConflict, gin.H{"error": "Already applied."})
		return
	}

	// 3. Handle External Redirects
	if appMethod == "EXTERNAL" {
		_, err = config.DB.Exec(ctx, `
			INSERT INTO job_applications (id, job_id, user_id, status, applied_at, updated_at, match_score, notes, documents, metadata, application_fee_paid) 
			VALUES ($1, $2, $3, 'Applied', NOW(), NOW(), 85, 'External Redirect', '[]', '{}', 0)`,
			uuid.New().String(), jobID, userIDStr)

		if err != nil {
			fmt.Printf("[DB ERROR] External Application Insert: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save external application"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"success": true, "isExternal": true, "applyTarget": applyTarget})
		return
	}

	// 4. Handle Internal/Email Logic
	var cvText, coverLetter, resumeURL, submittedFileName, visaStatus string
	applicationData := make(map[string]interface{})

	if strings.HasPrefix(c.GetHeader("Content-Type"), "multipart/form-data") {
		if err := c.Request.ParseMultipartForm(10 << 20); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to parse application form"})
			return
		}

		cvText = c.PostForm("cvText")
		coverLetter = c.PostForm("coverLetter")
		submittedFileName = c.PostForm("submittedFileName")
		visaStatus = c.PostForm("visa")

		applicationData["salary"] = c.PostForm("salaryExpectation")
		applicationData["workModel"] = c.PostForm("workModel")
		applicationData["visa"] = visaStatus
		applicationData["linkedin"] = c.PostForm("linkedin")
		applicationData["github"] = c.PostForm("github")
		applicationData["portfolio"] = c.PostForm("portfolio")
		applicationData["clTone"] = c.PostForm("clTone")
		applicationData["eeoGender"] = c.PostForm("eeoGender")
		applicationData["eeoVeteran"] = c.PostForm("eeoVeteran")
		applicationData["interestReason"] = c.PostForm("interestReason")

		file, err := c.FormFile("resume")
		if err == nil {
			resumeURL, err = storage.UploadFile(file, "resumes")
			if err != nil {
				fmt.Printf("[STORAGE ERROR] Resume upload failed: %v\n", err)
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload resume"})
				return
			}
		}
	} else {
		var p ApplicationPayload
		if err := c.ShouldBindJSON(&p); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid application payload"})
			return
		}

		cvText, coverLetter, submittedFileName = p.CvText, p.CoverLetter, p.SubmittedFileName
		visaStatus = p.Visa

		applicationData["salary"] = p.SalaryExpectation
		applicationData["workModel"] = p.WorkModel
		applicationData["visa"] = visaStatus
		applicationData["linkedin"] = p.Linkedin
		applicationData["github"] = p.Github
		applicationData["portfolio"] = p.Portfolio
		applicationData["clTone"] = p.ClTone
		applicationData["eeoGender"] = p.EeoGender
		applicationData["eeoVeteran"] = p.EeoVeteran
		applicationData["interestReason"] = p.InterestReason
	}

	// 5. Transactional DB Persistence
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start application transaction"})
		return
	}
	defer tx.Rollback(ctx)

	appID := uuid.New().String()

	// Map core parsed text so it saves inside the JSONB metadata column
	applicationData["cvText"] = cvText
	applicationData["coverLetter"] = coverLetter
	applicationData["submittedFileName"] = submittedFileName

	metadataBytes, _ := json.Marshal(applicationData)

	docsArray := []string{}
	if resumeURL != "" {
		docsArray = append(docsArray, resumeURL)
	} else if submittedFileName != "" {
		docsArray = append(docsArray, submittedFileName)
	} else {
		docsArray = append(docsArray, "Resume_Provided.pdf")
	}
	defaultDocs, _ := json.Marshal(docsArray)

	// Note: You must ensure 'stage' and 'interview_date' columns exist in DB (via the ALTER script provided earlier)
	_, err = tx.Exec(ctx, `
		INSERT INTO job_applications (id, job_id, user_id, status, stage, resume_url, metadata, documents, match_score, applied_at, updated_at) 
		VALUES ($1, $2, $3, 'Applied', 'Screening', $4, $5, $6, 85, NOW(), NOW())`,
		appID, jobID, userIDStr, resumeURL, metadataBytes, defaultDocs)

	if err != nil {
		fmt.Printf("[DB ERROR] Application Insert: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save application"})
		return
	}

	// 6. Record Application History
	historyText := fmt.Sprintf("Application submitted for %s role at %s.", jobTitle, jobCompany)
	if offersSponsorship && visaStatus == "yes" {
		historyText += " Visa sponsorship requested."
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO application_history (application_id, event_type, event_text, event_date) 
		VALUES ($1, 'system', $2, NOW())`,
		appID, historyText)

	if err != nil {
		fmt.Printf("[DB ERROR] History Insert: %v\n", err)
	}

	// 7. Trigger Email via Template Mailer
	if appMethod == "EMAIL" {
		emailData := map[string]interface{}{
			"ApplicantName": applicantName,
			"JobTitle":      jobTitle,
			"CoverLetter":   coverLetter,
			"ResumeURL":     resumeURL,
			"Metadata":      applicationData,
		}

		err := mailer.SendTemplateEmail([]string{applyTarget}, "application-notification", emailData)
		if err != nil {
			fmt.Printf("[MAILER ERROR]: %v\n", err)
		}
	}

	if err = tx.Commit(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to finalize application"})
		return
	}

	// Log successful application
	duration := time.Since(startTime).Milliseconds()
	go func() {
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(userID),
			Type:         notifications.ActivityTypeJobApply,
			Status:       notifications.ActivityStatusSuccess,
			Description:  fmt.Sprintf("Successfully applied for job: %s (%s at %s)", jobTitle, jobTitle, jobCompany),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("job"),
			ResourceID:   uuidPtr(uuid.MustParse(jobID)),
			DurationMs:   &duration,
		}
		_ = notifications.LogActivity(ctx, logInput)
	}()

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Application sent successfully"})
}

// Helper functions for logging
func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
