package workers // Fixed: Lowercase package

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"regexp"
	"strings"
	"time"

	"global-konnect-api/config"
)

// StartJobEngine boots up the background workers. Call this in main.go!
func StartJobEngine() {
	//fmt.Println("[SYSTEM] Starting Background Job Engine...")

	// Run immediately on startup
	go syncRemotiveJobs()
	go cleanupOldJobs()

	// Then run on a schedule (e.g., every 12 hours)
	ticker := time.NewTicker(12 * time.Hour)

	go func() {
		defer ticker.Stop() // Prevents resource leaks
		for range ticker.C {
			syncRemotiveJobs()
			cleanupOldJobs()
		}
	}()
}

// Define this at the top of your workers file
const EXTERNAL_SYSTEM_COMPANY_ID = "00000000-0000-0000-0000-000000000000"

func syncRemotiveJobs() {
	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Get("https://remotive.com/api/remote-jobs?category=software-dev")
	if err != nil {
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return
	}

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

	if err := json.NewDecoder(resp.Body).Decode(&apiData); err != nil {
		return
	}

	ctx := context.Background()
	insertedCount := 0
	htmlRegex := regexp.MustCompile("<[^>]*>")

	for _, job := range apiData.Jobs {
		externalID := fmt.Sprintf("remotive-%d", job.ID)
		salary := job.Salary
		if salary == "" {
			salary = "Competitive"
		}

		about := htmlRegex.ReplaceAllString(job.Description, "")
		about = strings.ReplaceAll(about, "&nbsp;", " ")

		runeAbout := []rune(about)
		if len(runeAbout) > 300 {
			about = string(runeAbout[:300]) + "..."
		} else {
			about = string(runeAbout)
		}

		// UPDATED QUERY: Now includes company_id
		query := `
          INSERT INTO jobs (
             company_id, title, company, location, salary, type, work_model, sponsorship, 
             about, application_method, apply_target, source, external_provider_id, status
          ) VALUES (
             $1, $2, $3, 'Remote (Global)', $4, $5, 'Remote', false, 
             $6, 'EXTERNAL', $7, 'REMOTIVE', $8, 'Active'
          )
          ON CONFLICT (external_provider_id) DO NOTHING
       `

		// Insert with the constant ID
		res, err := config.DB.Exec(ctx, query,
			EXTERNAL_SYSTEM_COMPANY_ID, // $1
			job.Title,                  // $2
			job.Company,                // $3
			salary,                     // $4
			job.Type,                   // $5
			about,                      // $6
			job.URL,                    // $7
			externalID,                 // $8
		)

		if err != nil {
			fmt.Printf("[WORKER WARN] Failed to insert job %s: %v\n", externalID, err)
			continue
		}

		if res.RowsAffected() > 0 {
			insertedCount++
		}
	}

	fmt.Printf("[WORKER] Sync complete. Added %d new jobs to database.\n", insertedCount)
}

// 2. THE SWEEPER FUNCTION (The Janitor)
func cleanupOldJobs() {
	//fmt.Println("[WORKER] Sweeping expired jobs...")

	// Use a specific timeout context for DB operations so they can't lock up forever
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	query := `
		DELETE FROM jobs 
		WHERE (deadline < CURRENT_TIMESTAMP) 
		   OR (source != 'INTERNAL' AND created_at < CURRENT_TIMESTAMP - INTERVAL '30 days')
	`

	res, err := config.DB.Exec(ctx, query)
	if err != nil {
		//fmt.Printf("[WORKER FAULT] Failed to clean jobs: %v\n", err)
		return
	}

	fmt.Printf("[WORKER] Sweep complete. Removed %d expired jobs.\n", res.RowsAffected())
}
