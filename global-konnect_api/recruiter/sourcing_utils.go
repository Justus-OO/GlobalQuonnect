package recruiter

import (
	"context"
	"fmt"
	"global-konnect-api/config"
	"global-konnect-api/messages"
)

func InviteToATSAndChat(ctx context.Context, userID, jobID, inviteMsg, companyID, senderID string) error {
	// 1. ATS Pipeline Logic
	var alreadyApplied bool
	_ = config.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM job_applications WHERE job_id = $1 AND user_id = $2)", jobID, userID).Scan(&alreadyApplied)

	if !alreadyApplied {
		var newAppID string
		insertQuery := `INSERT INTO job_applications (job_id, user_id, status) VALUES ($1, $2, 'Sourced') RETURNING id`
		if err := config.DB.QueryRow(ctx, insertQuery, jobID, userID).Scan(&newAppID); err == nil {
			historyText := fmt.Sprintf("Invited by %s", senderID)
			config.DB.Exec(ctx, "INSERT INTO application_history (application_id, event_type, event_text, event_date) VALUES ($1, 'recruiter_action', $2, NOW())", newAppID, historyText)
		}
	}

	// 2. Messaging: Resolve or Create the Conversation Tunnel
	var convoID string
	checkQuery := `SELECT id FROM conversations WHERE (recruiter_id=$1 AND seeker_id=$2) OR (recruiter_id=$2 AND seeker_id=$1) LIMIT 1`
	err := config.DB.QueryRow(ctx, checkQuery, senderID, userID).Scan(&convoID)

	if err != nil {
		var jobTitle string
		config.DB.QueryRow(ctx, "SELECT title FROM jobs WHERE id=$1", jobID).Scan(&jobTitle)

		insertConvoQuery := `INSERT INTO conversations (recruiter_id, seeker_id, status, job_title, is_ai_chat) VALUES ($1, $2, 'Invited', $3, FALSE) RETURNING id`
		err = config.DB.QueryRow(ctx, insertConvoQuery, senderID, userID, jobTitle).Scan(&convoID)
		if err != nil {
			return err
		}
	}

	// 3. Insert Message
	var newMsgID, timestamp string
	msgQuery := `INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3) RETURNING id, TO_CHAR(created_at, 'Mon DD, HH12:MI AM')`
	err = config.DB.QueryRow(ctx, msgQuery, convoID, senderID, inviteMsg).Scan(&newMsgID, &timestamp)
	if err != nil {
		return err
	}

	// 4. WebSocket Notification
	messages.Hub.SendToUser(userID, messages.WSNotification{
		Type:           "NEW_MESSAGE",
		ConversationID: convoID,
		Message:        messages.Message{ID: newMsgID, Sender: "them", Text: inviteMsg, Time: timestamp, Status: "delivered"},
	})

	return nil
}
