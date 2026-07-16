package workers

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/mailer"
)

// StartEmailWorker starts a background process to flush pending emails
func StartEmailWorker() {
	ticker := time.NewTicker(1 * time.Minute) // Check for pending emails every minute
	go func() {
		for range ticker.C {
			processEmailOutbox()
		}
	}()
}

func processEmailOutbox() {
	ctx := context.Background()

	// 1. Fetch pending emails (limit to 10 at a time to be kind to the SMTP server)
	rows, err := config.DB.Query(ctx, `
		SELECT id, recipient, subject, payload, attachments 
		FROM email_outbox 
		WHERE status = 'PENDING' OR (status = 'FAILED' AND retries < 5)
		LIMIT 10`)
	if err != nil {
		return
	}
	defer rows.Close()

	for rows.Next() {
		var id string
		var recipient, subject string
		var payloadJSON, attachmentsJSON []byte

		err := rows.Scan(&id, &recipient, &subject, &payloadJSON, &attachmentsJSON)
		if err != nil {
			continue
		}

		// 2. Unmarshal data
		var data map[string]interface{}
		json.Unmarshal(payloadJSON, &data)

		var attachments []string
		json.Unmarshal(attachmentsJSON, &attachments)

		// 3. Attempt Send
		// Using the professional MIME-compliant mailer we created earlier
		err = mailer.SendApplicationEmail([]string{recipient}, subject, "Your HTML Body Template Here...", attachments[0])

		if err != nil {
			fmt.Printf("[WORKER] Failed to send email %s: %v\n", id, err)
			config.DB.Exec(ctx, "UPDATE email_outbox SET status = 'FAILED', retries = retries + 1 WHERE id = $1", id)
		} else {
			config.DB.Exec(ctx, "UPDATE email_outbox SET status = 'SENT' WHERE id = $1", id)
		}
	}
}
