package applications

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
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
	userIDStr := fmt.Sprintf("%v", userIDContext)
	jobID := c.Param("id")

	ctx := c.Request.Context()

	go func(uID string) {
		defer func() {
			if r := recover(); r != nil {
				slog.Error("Recovered from panic in activity logger", "panic", r)
			}
		}()
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(uID),
			Type:         notifications.ActivityTypeJobApply,
			Status:       notifications.ActivityStatusPending,
			Description:  fmt.Sprintf("Attempting to apply for job: %s", jobID),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("job"),
			ResourceID:   uuidPtr(uuid.MustParse(jobID)),
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}(userIDStr)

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
		slog.Error("Job fetch failed in Apply", "error", err, "jobID", jobID)
		c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
		return
	}

	var applicantName string
	config.DB.QueryRow(ctx, "SELECT COALESCE(full_name, 'Candidate') FROM users WHERE id = $1", userIDStr).Scan(&applicantName)

	var hasApplied bool
	config.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM job_applications WHERE job_id=$1 AND user_id=$2)", jobID, userIDStr).Scan(&hasApplied)
	if hasApplied {
		errMsg := "Already applied to this job"
		go func(uID string) {
			defer func() {
				if r := recover(); r != nil {
					slog.Error("Recovered from panic in activity logger", "panic", r)
				}
			}()
			logInput := notifications.LogActivityInput{
				UserID:       uuid.MustParse(uID),
				Type:         notifications.ActivityTypeJobApply,
				Status:       notifications.ActivityStatusFailure,
				Description:  errMsg,
				IPAddress:    c.ClientIP(),
				UserAgent:    c.Request.UserAgent(),
				ErrorMessage: &errMsg,
			}
			_ = notifications.LogActivity(context.Background(), logInput)
		}(userIDStr)
		c.JSON(http.StatusConflict, gin.H{"error": "Already applied."})
		return
	}

	var userCredits int
	var isSubscriber bool
	var subExpires *time.Time

	err = config.DB.QueryRow(ctx, `
		SELECT COALESCE(credits, 0), COALESCE(is_subscriber, false), subscription_expires_at 
		FROM users WHERE id = $1`, userIDStr).Scan(&userCredits, &isSubscriber, &subExpires)

	if err != nil {
		slog.Error("Balance verification failed", "error", err, "userID", userIDStr)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify user account balance"})
		return
	}

	activeSubscriber := isSubscriber && (subExpires == nil || subExpires.After(time.Now()))

	if !activeSubscriber && userCredits <= 0 {
		c.JSON(http.StatusPaymentRequired, gin.H{
			"error":            "Insufficient credits to apply for this job.",
			"requiresPayment":  true,
			"creditsRemaining": 0,
			"upgradeUrl":       "/billing/upgrade",
		})
		return
	}

	var creditsRemaining int = -1

	if appMethod == "EXTERNAL" {
		if !activeSubscriber {
			err := config.DB.QueryRow(ctx, "UPDATE users SET credits = credits - 1 WHERE id = $1 AND credits > 0 RETURNING credits", userIDStr).Scan(&creditsRemaining)
			if err != nil {
				c.JSON(http.StatusPaymentRequired, gin.H{"error": "Insufficient credits for external application."})
				return
			}
			slog.Info("Credits deducted for external apply", "userID", userIDStr, "remaining", creditsRemaining)
		}

		_, err = config.DB.Exec(ctx, `
			INSERT INTO job_applications (id, job_id, user_id, status, applied_at, updated_at, match_score, notes, documents, metadata, application_fee_paid) 
			VALUES ($1, $2, $3, 'Applied', NOW(), NOW(), 85, 'External Redirect', '[]', '{}', 0)`,
			uuid.New().String(), jobID, userIDStr)

		if err != nil {
			slog.Error("External application insert failed", "error", err, "userID", userIDStr, "jobID", jobID)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save external application"})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"success":          true,
			"isExternal":       true,
			"applyTarget":      applyTarget,
			"creditsRemaining": creditsRemaining,
		})
		return
	}

	var cvText, coverLetter, resumeURL, clURL, submittedFileName, visaStatus string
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
				slog.Error("Resume upload failed", "error", err, "userID", userIDStr)
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload resume"})
				return
			}

			go func(uID string, url string) {
				defer func() {
					if r := recover(); r != nil {
						slog.Error("Recovered from panic in profile update", "panic", r)
					}
				}()
				config.DB.Exec(context.Background(), `
					INSERT INTO user_profiles (user_id, resume_url, updated_at) 
					VALUES ($1, $2, NOW()) 
					ON CONFLICT (user_id) DO UPDATE SET resume_url = EXCLUDED.resume_url
				`, uID, url)
			}(userIDStr, resumeURL)
		}

		clFile, err := c.FormFile("clFile")
		if err == nil {
			clURL, _ = storage.UploadFile(clFile, "cover_letters")
		}

	} else {
		var p struct {
			CvText            string `json:"cvText"`
			CoverLetter       string `json:"coverLetter"`
			SubmittedFileName string `json:"submittedFileName"`
			Visa              string `json:"visa"`
			SalaryExpectation string `json:"salaryExpectation"`
			WorkModel         string `json:"workModel"`
			Linkedin          string `json:"linkedin"`
			Github            string `json:"github"`
			Portfolio         string `json:"portfolio"`
			ClTone            string `json:"clTone"`
			EeoGender         string `json:"eeoGender"`
			EeoVeteran        string `json:"eeoVeteran"`
			InterestReason    string `json:"interestReason"`
		}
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

	if resumeURL == "" && submittedFileName != "" {
		err := config.DB.QueryRow(ctx, "SELECT resume_url FROM user_profiles WHERE user_id = $1", userIDStr).Scan(&resumeURL)
		if err != nil || resumeURL == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Could not locate your previously saved CV. Please upload it again."})
			return
		}
	}

	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start application transaction"})
		return
	}
	defer tx.Rollback(ctx)

	if !activeSubscriber {
		err := tx.QueryRow(ctx, "UPDATE users SET credits = credits - 1 WHERE id = $1 AND credits > 0 RETURNING credits", userIDStr).Scan(&creditsRemaining)
		if err != nil {
			slog.Error("Credit deduction failed or 0 credits", "error", err, "userID", userIDStr)
			c.JSON(http.StatusPaymentRequired, gin.H{"error": "Insufficient credits to finalize application."})
			return
		}
		slog.Info("Credits deducted for internal apply", "userID", userIDStr, "remaining", creditsRemaining)
	}

	appID := uuid.New().String()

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

	if clURL != "" {
		docsArray = append(docsArray, clURL)
	}

	defaultDocs, _ := json.Marshal(docsArray)

	_, err = tx.Exec(ctx, `
		INSERT INTO job_applications (id, job_id, user_id, status, stage, resume_url, metadata, documents, match_score, applied_at, updated_at) 
		VALUES ($1, $2, $3, 'Applied', 'Screening', $4, $5, $6, 85, NOW(), NOW())`,
		appID, jobID, userIDStr, resumeURL, metadataBytes, defaultDocs)

	if err != nil {
		slog.Error("Application insert failed", "error", err, "userID", userIDStr, "jobID", jobID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save application"})
		return
	}

	historyText := fmt.Sprintf("Application submitted for %s role at %s.", jobTitle, jobCompany)
	if offersSponsorship && visaStatus == "yes" {
		historyText += " Visa sponsorship requested."
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO application_history (application_id, event_type, event_text, event_date) 
		VALUES ($1, 'system', $2, NOW())`,
		appID, historyText)

	if err != nil {
		slog.Error("History insert failed", "error", err, "appID", appID)
	}

	if appMethod == "EMAIL" {
		emailData := map[string]interface{}{
			"ApplicantName": applicantName,
			"JobTitle":      jobTitle,
			"CoverLetter":   coverLetter,
			"Metadata":      applicationData,
		}
		payloadBytes, _ := json.Marshal(emailData)

		attachments := []string{}
		if resumeURL != "" {
			attachments = append(attachments, resumeURL)
		}
		if clURL != "" {
			attachments = append(attachments, clURL)
		}

		_, err = tx.Exec(ctx, `
			INSERT INTO email_outbox (id, recipient, subject, payload, attachments, status, retry_count, created_at)
			VALUES ($1, $2, $3, $4, $5, 'PENDING', 0, NOW())`,
			uuid.New().String(),
			applyTarget,
			fmt.Sprintf("New Job Application: %s - %s", jobTitle, applicantName),
			payloadBytes,
			attachments)

		if err != nil {
			slog.Error("Failed to queue email in outbox", "error", err, "appID", appID)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to queue application routing"})
			return
		}
	}

	if err = tx.Commit(ctx); err != nil {
		slog.Error("Transaction commit failed", "error", err, "appID", appID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to finalize application"})
		return
	}

	duration := time.Since(startTime).Milliseconds()
	slog.Info("Application successfully submitted",
		"userID", userIDStr,
		"jobID", jobID,
		"duration_ms", duration,
	)

	go func(uID string) {
		defer func() {
			if r := recover(); r != nil {
				slog.Error("Recovered from panic in activity logger", "panic", r)
			}
		}()
		logInput := notifications.LogActivityInput{
			UserID:       uuid.MustParse(uID),
			Type:         notifications.ActivityTypeJobApply,
			Status:       notifications.ActivityStatusSuccess,
			Description:  fmt.Sprintf("Successfully applied for job: %s (%s at %s)", jobTitle, jobTitle, jobCompany),
			IPAddress:    c.ClientIP(),
			UserAgent:    c.Request.UserAgent(),
			ResourceType: strPtr("job"),
			ResourceID:   uuidPtr(uuid.MustParse(jobID)),
			DurationMs:   &duration,
		}
		_ = notifications.LogActivity(context.Background(), logInput)
	}(userIDStr)

	c.JSON(http.StatusOK, gin.H{
		"success":          true,
		"message":          "Application sent successfully",
		"creditsRemaining": creditsRemaining,
	})
}

func strPtr(s string) *string {
	return &s
}

func uuidPtr(id uuid.UUID) *uuid.UUID {
	return &id
}
