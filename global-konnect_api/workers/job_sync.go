package workers

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
)

// StartJobEngine boots up the background workers. Call this in main.go!
func StartJobEngine() {
	fmt.Println("[SYSTEM] Starting Background Job Engine...")

	// Run immediately on startup
	go syncRemotiveJobs()
	go cleanupOldJobs()

	// Then run on a schedule (e.g., every 12 hours)
	ticker := time.NewTicker(12 * time.Hour)
	go func() {
		for range ticker.C {
			syncRemotiveJobs()
			cleanupOldJobs()
		}
	}()
}

// 1. THE EXTRACT & LOAD FUNCTION (The Ingestion Engine)
func syncRemotiveJobs() {
	fmt.Println("[WORKER] Syncing jobs from Remotive API...")

	// Fetch tech jobs from the API
	resp, err := http.Get("https://remotive.com/api/remote-jobs?category=software-dev")
	if err != nil {
		fmt.Printf("[WORKER FAULT] Remotive API offline: %v\n", err)
		return
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(resp.Body)

	// Quick struct to parse just what we need
	var apiData struct {
		Jobs []struct {
			ID          int    `json:"id"`
			Title       string `json:"title"`
			Company     string `json:"company_name"`
			URL         string `json:"url"`
			Description string `json:"description"`
			Type        string `json:"job_type"`
			Salary      string `json:"salary"`
		} `json:"jobs"`
	}
	json.Unmarshal(bodyBytes, &apiData)

	ctx := context.Background()
	insertedCount := 0

	for _, job := range apiData.Jobs {
		externalID := fmt.Sprintf("remotive-%d", job.ID)
		salary := job.Salary
		if salary == "" {
			salary = "Competitive"
		}

		// Clean HTML tags from description snippet
		about := job.Description
		if len(about) > 300 {
			about = about[:300] + "..."
		}
		about = strings.ReplaceAll(about, "<p>", "")
		about = strings.ReplaceAll(about, "</p>", "\n")

		// UPSERT QUERY: Insert if new. If it already exists (conflict on external_provider_id), do nothing.
		query := `
			INSERT INTO jobs (
				title, company, location, salary, type, work_model, sponsorship, 
				about, application_method, apply_target, source, external_provider_id
			) VALUES (
				$1, $2, 'Remote (Global)', $3, $4, 'Remote', false, 
				$5, 'EXTERNAL', $6, 'REMOTIVE', $7
			)
			ON CONFLICT (external_provider_id) DO NOTHING
		`

		res, err := config.DB.Exec(ctx, query,
			job.Title, job.Company, salary, job.Type,
			about, job.URL, externalID,
		)

		if err == nil && res.RowsAffected() > 0 {
			insertedCount++
		}
	}

	fmt.Printf("[WORKER] Sync complete. Added %d new jobs to database.\n", insertedCount)
}

// 2. THE SWEEPER FUNCTION (The Janitor)
func cleanupOldJobs() {
	fmt.Println("[WORKER] Sweeping expired jobs...")

	ctx := context.Background()

	// Logic: Delete jobs where the deadline has passed, OR if it's an external API job older than 30 days
	query := `
		DELETE FROM jobs 
		WHERE (deadline < CURRENT_TIMESTAMP) 
		   OR (source != 'INTERNAL' AND created_at < CURRENT_TIMESTAMP - INTERVAL '30 days')
	`

	res, err := config.DB.Exec(ctx, query)
	if err != nil {
		fmt.Printf("[WORKER FAULT] Failed to clean jobs: %v\n", err)
		return
	}

	fmt.Printf("[WORKER] Sweep complete. Removed %d expired jobs.\n", res.RowsAffected())
}
