package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"global-konnect-api/config"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ============================================================================
// 1. BILLING OVERVIEW (KPIs & QUOTAS)
// ============================================================================
func GetBillingOverview(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := context.Background()

	query := `
		SELECT 
			COALESCE(subscription_plan, 'Free Tier') as plan,
			COALESCE(TO_CHAR(next_billing_date, 'Mon DD, YYYY'), 'N/A') as next_invoice_date,
			job_quota_used, job_quota_max,
			ai_tokens_used, ai_tokens_max
		FROM companies
		WHERE id = $1
	`

	var plan, nextDate string
	var jobUsed, jobMax, aiUsed, aiMax int

	err := config.DB.QueryRow(ctx, query, companyID).Scan(&plan, &nextDate, &jobUsed, &jobMax, &aiUsed, &aiMax)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load billing overview"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"plan":            plan,
		"nextInvoiceDate": nextDate,
		"jobUsage":        gin.H{"used": jobUsed, "limit": jobMax},
		"aiUsage":         gin.H{"used": aiUsed, "limit": aiMax},
	})
}

// ============================================================================
// 2. INVOICE HISTORY
// ============================================================================
func GetInvoices(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := context.Background()

	query := `
		SELECT 
			id, TO_CHAR(created_at, 'Mon DD, YYYY') as date, 
			amount, status, plan_name, payment_method, COALESCE(pdf_url, '#') as pdf_url
		FROM company_invoices
		WHERE company_id = $1
		ORDER BY created_at DESC
	`

	rows, err := config.DB.Query(ctx, query, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load invoices"})
		return
	}
	defer rows.Close()

	var invoices []map[string]interface{}
	for rows.Next() {
		var id, date, amount, status, plan, method, pdfUrl string
		if err := rows.Scan(&id, &date, &amount, &status, &plan, &method, &pdfUrl); err == nil {
			invoices = append(invoices, map[string]interface{}{
				"id": id, "date": date, "amount": amount, "status": status,
				"plan": plan, "method": method, "pdfUrl": pdfUrl,
			})
		}
	}

	if invoices == nil {
		invoices = []map[string]interface{}{}
	}
	c.JSON(http.StatusOK, invoices)
}

// ============================================================================
// 3. TAX & COMPLIANCE
// ============================================================================
func GetComplianceInfo(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := context.Background()

	query := `
		SELECT 
			name, COALESCE(tax_id, '') as tax_id, 
			COALESCE(billing_address, '') as billing_address,
			COALESCE(billing_emails, '[]'::jsonb) as billing_emails
		FROM companies
		WHERE id = $1
	`

	var name, taxID, address string
	var emailsBytes []byte

	err := config.DB.QueryRow(ctx, query, companyID).Scan(&name, &taxID, &address, &emailsBytes)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load compliance data"})
		return
	}

	var emails []string
	json.Unmarshal(emailsBytes, &emails)

	c.JSON(http.StatusOK, gin.H{
		"companyName":    name,
		"taxId":          taxID,
		"billingAddress": address,
		"billingEmails":  emails,
	})
}
func UpdateComplianceInfo(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	var payload struct {
		TaxID          string   `json:"taxId"`
		BillingAddress string   `json:"billingAddress"`
		BillingEmails  []string `json:"billingEmails"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	// FIX: Marshal the slice into a JSON string so Postgres can store it in the JSONB column
	emailsJSON, err := json.Marshal(payload.BillingEmails)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process email list"})
		return
	}

	ctx := context.Background()
	query := `
       UPDATE companies 
       SET tax_id = $1, billing_address = $2, billing_emails = $3
       WHERE id = $4
    `

	_, err = config.DB.Exec(ctx, query, payload.TaxID, payload.BillingAddress, emailsJSON, companyID)
	if err != nil {
		fmt.Printf("[SQL ERROR - UpdateCompliance]: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update compliance information"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}
func GetPaymentMethods(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := context.Background()

	query := `
		SELECT id, type, details, is_default
		FROM payment_methods
		WHERE company_id = $1
		ORDER BY is_default DESC, created_at DESC
	`

	rows, err := config.DB.Query(ctx, query, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load payment methods"})
		return
	}
	defer rows.Close()

	var methods []map[string]interface{}
	for rows.Next() {
		var id, methodType, details string
		var isDefault bool
		if err := rows.Scan(&id, &methodType, &details, &isDefault); err == nil {
			methods = append(methods, map[string]interface{}{
				"id": id, "type": methodType, "details": details, "isDefault": isDefault,
			})
		}
	}

	if methods == nil {
		methods = []map[string]interface{}{}
	}
	c.JSON(http.StatusOK, methods)
}
