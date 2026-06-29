package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"global-konnect-api/config"
	"global-konnect-api/payment"
	"net/http"
	"time"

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

// ============================================================================
// 4. CANCEL SUBSCRIPTION / DOWNGRADE
// ============================================================================
func CancelSubscription(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := context.Background()

	// 1. Verify current plan
	var currentPlan string
	err := config.DB.QueryRow(ctx, "SELECT subscription_plan FROM companies WHERE id = $1", companyID).Scan(&currentPlan)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify current subscription"})
		return
	}

	if currentPlan == "Free Tier" || currentPlan == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "You are already on the Free Tier."})
		return
	}

	// 2. Perform the cancellation (Downgrade to Free Tier immediately or at billing cycle end)
	// For this example, we downgrade immediately.
	query := `
        UPDATE companies 
        SET subscription_plan = 'Free Tier', 
            next_billing_date = NULL, 
            updated_at = NOW()
        WHERE id = $1
    `
	_, err = config.DB.Exec(ctx, query, companyID)
	if err != nil {
		fmt.Printf("[SQL ERROR - CancelSubscription]: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to cancel subscription."})
		return
	}

	// 3. Log the action
	logQuery := `
        INSERT INTO billing_history (company_id, action, details, created_at)
        VALUES ($1, 'CANCEL_SUBSCRIPTION', $2, NOW())
    `
	details := fmt.Sprintf("Cancelled plan: %s", currentPlan)
	config.DB.Exec(ctx, logQuery, companyID, details)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Subscription cancelled successfully. You are now on the Free Tier.",
	})
}

// ============================================================================
// 5. UPGRADE / CHANGE SUBSCRIPTION PLAN (SECURED PAYMENT FLOW)
// ============================================================================
func UpgradeSubscription(c *gin.Context) {
	companyID, exists := c.Get("companyID")
	userID, _ := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	companyIDStr := fmt.Sprintf("%v", companyID)
	userIDStr := fmt.Sprintf("%v", userID)

	var payload struct {
		PlanName string `json:"planName" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Plan name is required"})
		return
	}

	ctx := c.Request.Context()

	// 1. Fetch the Company's Default Payment Method
	var gatewayType, details string
	err := config.DB.QueryRow(ctx,
		"SELECT type, details FROM payment_methods WHERE company_id = $1 AND is_default = true",
		companyID).Scan(&gatewayType, &details)

	if err != nil {
		c.JSON(http.StatusPaymentRequired, gin.H{"error": "No default payment method found. Please set one in your wallet."})
		return
	}

	// 2. Set Pricing Based on Plan Name
	var amount float64
	switch payload.PlanName {
	case "Pro Networker":
		amount = 49.00
	case "Premium Passport":
		amount = 99.00
	case "Enterprise Hub":
		amount = 299.00
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan selected."})
		return
	}

	// 3. Prepare Metadata for the Webhook Fulfiller
	// This ensures that when the payment succeeds, the Fulfiller knows EXACTLY which company and plan to upgrade
	metadataBytes, _ := json.Marshal(map[string]string{
		"company_id": companyIDStr,
		"plan_name":  payload.PlanName,
	})

	// Ensure your map matches your defined constants
	req := payment.PaymentRequest{
		UserID:         userIDStr,
		Amount:         amount,
		Currency:       "USD",
		Purpose:        payment.PurposeCompanySubscription, // Now valid
		Gateway:        gatewayType,                        // Remains a string as per your struct
		Phone:          details,
		IdempotencyKey: fmt.Sprintf("company_upgrade_%s_%d", companyIDStr, time.Now().Unix()),
		ReturnURL:      "http://localhost:5173/recruiter/billing?status=success",
		Metadata:       metadataBytes,
	}

	// 5. Trigger the Payment Service
	paymentService := payment.NewPaymentService(
		&payment.StripeProvider{},
		&payment.PaystackProvider{},
		payment.GetMpesaProvider(),
	)

	resp, err := paymentService.ProcessCheckout(ctx, req)
	if err != nil {
		fmt.Printf("[BILLING ERROR] Checkout failed for company %s: %v\n", companyIDStr, err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "Payment initialization failed. Please check gateway logs."})
		return
	}

	// 6. Return response to React (Frontend handles Redirect or STK prompt)
	c.JSON(http.StatusOK, resp)
}
func AddPaymentMethod(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	var payload struct {
		Type    string `json:"type" binding:"required"`    // 'card' or 'mpesa'
		Details string `json:"details" binding:"required"` // e.g., "**** **** **** 4242" or "2547XXXXXXXX"
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payment method details"})
		return
	}

	ctx := context.Background()

	// If this is their first payment method, make it the default automatically
	var count int
	config.DB.QueryRow(ctx, "SELECT COUNT(*) FROM payment_methods WHERE company_id = $1", companyID).Scan(&count)
	isDefault := count == 0

	query := `
		INSERT INTO payment_methods (company_id, type, details, is_default, created_at)
		VALUES ($1, $2, $3, $4, NOW())
		RETURNING id
	`
	var newID string
	err := config.DB.QueryRow(ctx, query, companyID, payload.Type, payload.Details, isDefault).Scan(&newID)

	if err != nil {
		fmt.Printf("[SQL ERROR - AddPaymentMethod]: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save payment method"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "id": newID})
}

// ============================================================================
// 7. SET DEFAULT PAYMENT METHOD
// ============================================================================
func SetDefaultPaymentMethod(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	methodID := c.Param("id")

	if methodID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Method ID is required"})
		return
	}

	ctx := context.Background()
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database transaction failed"})
		return
	}
	defer tx.Rollback(ctx)

	// Step 1: Remove default status from all existing methods for this company
	_, err = tx.Exec(ctx, "UPDATE payment_methods SET is_default = false WHERE company_id = $1", companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reset current defaults"})
		return
	}

	// Step 2: Set the requested method as the new default
	res, err := tx.Exec(ctx, "UPDATE payment_methods SET is_default = true WHERE id = $1 AND company_id = $2", methodID, companyID)
	if err != nil || res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Payment method not found or does not belong to you"})
		return
	}

	tx.Commit(ctx)
	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Default payment method updated"})
}

// ============================================================================
// 8. EXPORT STATEMENT (CSV GENERATOR)
// ============================================================================
func ExportInvoicesCSV(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := context.Background()

	query := `
		SELECT id, TO_CHAR(created_at, 'YYYY-MM-DD'), amount, status, plan_name 
		FROM company_invoices 
		WHERE company_id = $1 
		ORDER BY created_at DESC
	`

	rows, err := config.DB.Query(ctx, query, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch ledger"})
		return
	}
	defer rows.Close()

	// Set headers to force browser download
	c.Header("Content-Disposition", "attachment; filename=billing_statement.csv")
	c.Header("Content-Type", "text/csv")
	c.String(http.StatusOK, "Invoice ID,Date,Amount,Status,Plan\n")

	for rows.Next() {
		var id, date, amount, status, plan string
		if err := rows.Scan(&id, &date, &amount, &status, &plan); err == nil {
			// Write directly to the HTTP response stream
			c.String(http.StatusOK, fmt.Sprintf("%s,%s,%s,%s,%s\n", id, date, amount, status, plan))
		}
	}
}

// Add this to your recruiter package (e.g., recruiter/billing.go)

func VerifyAndUpgradePlan(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	var payload struct {
		PlanID           string `json:"planId" binding:"required"`
		Gateway          string `json:"gateway" binding:"required"`
		GatewayReference string `json:"gatewayReference" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid verification payload"})
		return
	}

	ctx := c.Request.Context()

	// 1. Initialize your payment providers
	paymentService := payment.NewPaymentService(
		&payment.StripeProvider{},
		&payment.PaystackProvider{},
		payment.GetMpesaProvider(),
	)

	// Cast the gateway string safely
	selectedGateway := payment.PaymentGateway(payload.Gateway)
	provider, exists := paymentService.Gateways[selectedGateway]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or unsupported gateway"})
		return
	}

	// 2. Ask the Gateway (Stripe/Paystack) for the absolute truth
	isPaid, err := provider.VerifyPayment(ctx, payload.GatewayReference)
	if err != nil || !isPaid {
		c.JSON(http.StatusPaymentRequired, gin.H{"error": "Payment verification failed or was declined by the gateway"})
		return
	}

	// 3. ATOMIC FULFILLMENT: Payment is real, upgrade the company instantly
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error during upgrade"})
		return
	}
	defer tx.Rollback(ctx)

	// Apply the premium plan
	_, err = tx.Exec(ctx, `
        UPDATE companies 
        SET subscription_plan = $1, next_billing_date = NOW() + INTERVAL '1 month'
        WHERE id = $2
    `, payload.PlanID, companyID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to apply upgrade benefits"})
		return
	}

	// Retroactively log the successful transaction so it shows up in their Billing History tab
	companyIDStr := fmt.Sprintf("%v", companyID)
	_, err = tx.Exec(ctx, `
        INSERT INTO billing_transactions 
        (user_id, purpose, amount, currency, gateway, gateway_reference, status)
        VALUES ($1, 'COMPANY_SUBSCRIPTION', 0, 'USD', $2, $3, 'SUCCESS')
    `, companyIDStr, selectedGateway, payload.GatewayReference)

	if err != nil {
		// We don't fail the whole request if logging fails, but we rollback just in case
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate receipt"})
		return
	}

	// Lock it in!
	tx.Commit(ctx)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Plan successfully verified and upgraded",
	})
}
