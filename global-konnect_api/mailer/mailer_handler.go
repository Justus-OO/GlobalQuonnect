package mailer

import (
	"bytes"
	"context"
	"encoding/base64"
	"fmt"
	"html/template"
	"io"
	"net/http"
	"net/smtp"
	"path/filepath"
	"strings"

	"global-konnect-api/config"
)

// SendTemplateEmail fetches a template from the DB, injects data, and sends the email
func SendTemplateEmail(to []string, templateSlug string, templateData interface{}) error {
	ctx := context.Background()

	// 1. Fetch the raw template and subject from the database
	var rawSubject, rawBody string
	err := config.DB.QueryRow(ctx, "SELECT subject, body FROM email_templates WHERE slug = $1", templateSlug).Scan(&rawSubject, &rawBody)
	if err != nil {
		return fmt.Errorf("failed to locate email template '%s': %v", templateSlug, err)
	}

	// 2. Parse and execute the Subject (so subjects can have variables like "Role")
	subjTmpl, err := template.New("subject").Parse(rawSubject)
	if err != nil {
		return fmt.Errorf("failed to parse subject template: %v", err)
	}
	var parsedSubject bytes.Buffer
	if err := subjTmpl.Execute(&parsedSubject, templateData); err != nil {
		return fmt.Errorf("failed to inject data into subject: %v", err)
	}

	// 3. Parse and execute the HTML Body
	bodyTmpl, err := template.New("body").Parse(rawBody)
	if err != nil {
		return fmt.Errorf("failed to parse body template: %v", err)
	}
	var parsedBody bytes.Buffer
	if err := bodyTmpl.Execute(&parsedBody, templateData); err != nil {
		return fmt.Errorf("failed to inject data into body: %v", err)
	}

	// 4. Send the compiled email using your existing SMTP configuration
	return sendRawSMTP(to, parsedSubject.String(), parsedBody.String())
}

// sendRawSMTP is an internal helper that handles the actual dispatch (moved from your previous code)
func sendRawSMTP(to []string, subject string, htmlBody string) error {
	host := config.Get("SMTP_HOST", "smtp.gmail.com")
	port := config.Get("SMTP_PORT", "587")
	user := config.Get("SMTP_USER", "")
	pass := config.Get("SMTP_PASS", "")
	fromEmail := config.Get("SMTP_FROM_ADDRESS", "hello@globalkonnect.com")
	fromName := config.Get("SMTP_FROM_NAME", "GlobalKonnect")

	if user == "" || pass == "" {
		return fmt.Errorf("mailer configuration is incomplete")
	}

	headers := make(map[string]string)
	headers["From"] = fmt.Sprintf("%s <%s>", fromName, fromEmail)
	headers["To"] = strings.Join(to, ",")
	headers["Subject"] = subject
	headers["MIME-version"] = "1.0"
	headers["Content-Type"] = "text/html; charset=\"UTF-8\""

	var message strings.Builder
	for k, v := range headers {
		message.WriteString(fmt.Sprintf("%s: %s\r\n", k, v))
	}
	message.WriteString("\r\n")
	message.WriteString(htmlBody)

	auth := smtp.PlainAuth("", user, pass, host)
	addr := fmt.Sprintf("%s:%s", host, port)

	return smtp.SendMail(addr, auth, fromEmail, to, []byte(message.String()))
}

func SendApplicationEmail(to []string, subject string, htmlBody string, attachmentURL string) error {
	host := config.Get("SMTP_HOST", "smtp.gmail.com")
	port := config.Get("SMTP_PORT", "587")
	user := config.Get("SMTP_USER", "")
	pass := config.Get("SMTP_PASS", "")
	fromEmail := config.Get("SMTP_FROM_ADDRESS", "hello@globalkonnect.com")

	// Create a new boundary for multi-part
	boundary := "global-konnect-boundary-12345"

	var message bytes.Buffer
	message.WriteString(fmt.Sprintf("From: %s\r\n", fromEmail))
	message.WriteString(fmt.Sprintf("To: %s\r\n", strings.Join(to, ",")))
	message.WriteString(fmt.Sprintf("Subject: %s\r\n", subject))
	message.WriteString("MIME-Version: 1.0\r\n")
	message.WriteString(fmt.Sprintf("Content-Type: multipart/mixed; boundary=%s\r\n\r\n", boundary))

	// 1. Add HTML Body
	message.WriteString(fmt.Sprintf("--%s\r\n", boundary))
	message.WriteString("Content-Type: text/html; charset=UTF-8\r\n\r\n")
	message.WriteString(htmlBody)
	message.WriteString("\r\n")

	// 2. Add Attachment (Fetching from storage/URL)
	if attachmentURL != "" {
		resp, err := http.Get(attachmentURL)
		if err == nil {
			defer resp.Body.Close()
			fileBytes, _ := io.ReadAll(resp.Body)
			encoded := base64.StdEncoding.EncodeToString(fileBytes)

			message.WriteString(fmt.Sprintf("--%s\r\n", boundary))
			message.WriteString("Content-Type: application/pdf\r\n")
			message.WriteString("Content-Transfer-Encoding: base64\r\n")
			message.WriteString(fmt.Sprintf("Content-Disposition: attachment; filename=\"%s\"\r\n\r\n", filepath.Base(attachmentURL)))
			message.WriteString(encoded)
			message.WriteString("\r\n")
		}
	}

	message.WriteString(fmt.Sprintf("--%s--", boundary))

	auth := smtp.PlainAuth("", user, pass, host)
	return smtp.SendMail(fmt.Sprintf("%s:%s", host, port), auth, fromEmail, to, message.Bytes())
}
