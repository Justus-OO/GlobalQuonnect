package recruiter

import (
	"context"
	"encoding/json"
	"fmt"
	"global-konnect-api/config"
	"global-konnect-api/payment"
	"log/slog"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

func GetBillingOverview(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := c.Request.Context()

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
		slog.Error("Failed to load billing overview", "error", err, "companyID", companyID)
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

func GetInvoices(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := c.Request.Context()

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
		slog.Error("Failed to load invoices", "error", err, "companyID", companyID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load invoices"})
		return
	}
	defer rows.Close()

	var invoices []map[string]interface{}
	for rows.Next() {
		var id, date, amount, status, plan, method, pdfUrl string
		if err := rows.Scan(&id, &date, &amount, &status, &plan, &method, &pdfUrl); err == nil {
			invoices = append(invoices, map[string]interface{}{
				"id":     id,
				"date":   date,
				"amount": amount,
				"status": status,
				"plan":   plan,
				"method": method,
				"pdfUrl": pdfUrl,
			})
		}
	}

	if invoices == nil {
		invoices = []map[string]interface{}{}
	}
	c.JSON(http.StatusOK, invoices)
}

func GetComplianceInfo(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := c.Request.Context()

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
		slog.Error("Failed to load compliance data", "error", err, "companyID", companyID)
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

	emailsJSON, err := json.Marshal(payload.BillingEmails)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process email list"})
		return
	}

	ctx := c.Request.Context()
	query := `
       UPDATE companies 
       SET tax_id = $1, billing_address = $2, billing_emails = $3
       WHERE id = $4
    `

	_, err = config.DB.Exec(ctx, query, payload.TaxID, payload.BillingAddress, emailsJSON, companyID)
	if err != nil {
		slog.Error("Failed to update compliance info", "error", err, "companyID", companyID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update compliance information"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

func GetPaymentMethods(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := c.Request.Context()

	query := `
       SELECT id, type, details, is_default
       FROM payment_methods
       WHERE company_id = $1
       ORDER BY is_default DESC, created_at DESC
    `

	rows, err := config.DB.Query(ctx, query, companyID)
	if err != nil {
		slog.Error("Failed to load payment methods", "error", err, "companyID", companyID)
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
				"id":        id,
				"type":      methodType,
				"details":   details,
				"isDefault": isDefault,
			})
		}
	}

	if methods == nil {
		methods = []map[string]interface{}{}
	}
	c.JSON(http.StatusOK, methods)
}

func CancelSubscription(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := c.Request.Context()

	var currentPlan string
	err := config.DB.QueryRow(ctx, "SELECT subscription_plan FROM companies WHERE id = $1", companyID).Scan(&currentPlan)

	if err != nil {
		slog.Error("Failed to verify subscription", "error", err, "companyID", companyID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify current subscription"})
		return
	}

	if currentPlan == "Free Tier" || currentPlan == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "You are already on the Free Tier."})
		return
	}

	query := `
        UPDATE companies 
        SET subscription_plan = 'Free Tier', 
            next_billing_date = NULL, 
            updated_at = NOW()
        WHERE id = $1
    `
	_, err = config.DB.Exec(ctx, query, companyID)
	if err != nil {
		slog.Error("Failed to cancel subscription", "error", err, "companyID", companyID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to cancel subscription."})
		return
	}

	logQuery := `
        INSERT INTO billing_history (company_id, action, details, created_at)
        VALUES ($1, 'CANCEL_SUBSCRIPTION', $2, NOW())
    `
	details := fmt.Sprintf("Cancelled plan: %s", currentPlan)
	config.DB.Exec(context.Background(), logQuery, companyID, details)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Subscription cancelled successfully. You are now on the Free Tier.",
	})
}

// 1. ADD THIS STRUCT: Must match what the React frontend sends
type UpgradePayload struct {
	PlanName       string `json:"planName" binding:"required"`
	Gateway        string `json:"gateway" binding:"required"`
	IdempotencyKey string `json:"idempotencyKey" binding:"required"`
	Phone          string `json:"phone"` // Optional, required for M-PESA
}

// 2. UPDATE THIS FUNCTION
func UpgradeSubscription(c *gin.Context, paymentService *payment.Service) {
	companyID, exists := c.Get("companyID")
	userID, _ := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	companyIDStr := fmt.Sprintf("%v", companyID)
	userIDStr := fmt.Sprintf("%v", userID)

	var payload UpgradePayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		slog.Error("Invalid upgrade payload", "error", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload format. Ensure planName, gateway, and idempotencyKey are provided."})
		return
	}

	ctx := c.Request.Context()

	// 1. Fetch Plan Details from DB (Dynamic Pricing - SECURITY CHECK)
	// We do not trust the frontend's price. We look it up using the PlanName.
	var planID string
	var amount float64
	var currency string
	err := config.DB.QueryRow(ctx,
		"SELECT id, amount, currency FROM pricing_plans WHERE name = $1 AND is_active = true",
		payload.PlanName).Scan(&planID, &amount, &currency)

	if err != nil {
		slog.Warn("Attempted upgrade with invalid plan", "planName", payload.PlanName, "companyID", companyIDStr)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or inactive plan selected."})
		return
	}

	// 2. Metadata for Webhook Fulfiller
	metadataBytes, _ := json.Marshal(map[string]string{
		"company_id": companyIDStr,
		"plan_id":    planID,
		"plan_name":  payload.PlanName,
	})

	// 3. Construct Secure Payment Request
	req := payment.PaymentRequest{
		UserID:         userIDStr,
		Amount:         amount,   // Secure: Pulled from DB
		Currency:       currency, // Secure: Pulled from DB
		Purpose:        payment.PurposeCompanySubscription,
		Gateway:        payload.Gateway, // Uses the gateway selected in the UI
		Phone:          payload.Phone,   // Uses the phone entered in the UI
		IdempotencyKey: payload.IdempotencyKey,
		ReturnURL:      "http://localhost:5173/recruiter/billing?status=success",
		Metadata:       json.RawMessage(metadataBytes),
	}

	// 4. Trigger Centralized Service
	resp, err := paymentService.ProcessCheckout(ctx, req)
	if err != nil {
		slog.Error("Checkout failed", "error", err, "companyID", companyIDStr)
		c.JSON(http.StatusBadGateway, gin.H{"error": "Payment initialization failed. Please try again."})
		return
	}

	// 5. Return mapped response for frontend
	// React needs actionUrl to hold the Stripe Client Secret
	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"message":     resp.Message,
		"checkoutUrl": resp.CheckoutURL,
		"actionUrl":   resp.GatewayReference,
		"reference":   resp.GatewayReference,
	})
}

func AddPaymentMethod(c *gin.Context) {
	companyID, _ := c.Get("companyID")

	var payload struct {
		Type    string `json:"type" binding:"required"`
		Details string `json:"details" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payment method details"})
		return
	}

	ctx := c.Request.Context()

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
		slog.Error("Failed to add payment method", "error", err, "companyID", companyID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save payment method"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "id": newID})
}

func SetDefaultPaymentMethod(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	methodID := c.Param("id")

	if methodID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Method ID is required"})
		return
	}

	ctx := c.Request.Context()
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database transaction failed"})
		return
	}
	defer tx.Rollback(ctx)

	_, err = tx.Exec(ctx, "UPDATE payment_methods SET is_default = false WHERE company_id = $1", companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reset current defaults"})
		return
	}

	res, err := tx.Exec(ctx, "UPDATE payment_methods SET is_default = true WHERE id = $1 AND company_id = $2", methodID, companyID)
	if err != nil || res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Payment method not found or does not belong to you"})
		return
	}

	tx.Commit(ctx)
	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Default payment method updated"})
}

func ExportInvoicesCSV(c *gin.Context) {
	companyID, _ := c.Get("companyID")
	ctx := c.Request.Context()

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

	c.Header("Content-Disposition", "attachment; filename=billing_statement.csv")
	c.Header("Content-Type", "text/csv")
	c.String(http.StatusOK, "Invoice ID,Date,Amount,Status,Plan\n")

	for rows.Next() {
		var id, date, amount, status, plan string
		if err := rows.Scan(&id, &date, &amount, &status, &plan); err == nil {
			c.String(http.StatusOK, fmt.Sprintf("%s,%s,%s,%s,%s\n", id, date, amount, status, plan))
		}
	}
}

type VerifyPayload struct {
	PlanName         string `json:"planName" binding:"required"`
	Gateway          string `json:"gateway" binding:"required"`
	GatewayReference string `json:"gatewayReference" binding:"required"`
}

func VerifyAndUpgradePlan(c *gin.Context, paymentService *payment.Service) {
	var payload VerifyPayload

	if err := c.ShouldBindJSON(&payload); err != nil {
		fmt.Printf("[BILLING VERIFY] Payload parse error: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid verification payload format"})
		return
	}

	ctx := c.Request.Context()
	gateway := payment.PaymentGateway(strings.ToUpper(payload.Gateway))

	// 1. Unified Fulfillment
	// The Service layer handles the DB transaction, DB row locking (FOR UPDATE),
	// receipt generation, and subscription status update inside VerifyAndFulfill.
	err := paymentService.VerifyAndFulfill(ctx, gateway, payload.GatewayReference)

	if err != nil {
		// Log the exact error for internal debugging
		slog.Error("Verification and fulfillment failed",
			"error", err,
			"gateway", gateway,
			"ref", payload.GatewayReference,
			"plan", payload.PlanName)

		// Return a clean error to the frontend
		c.JSON(http.StatusPaymentRequired, gin.H{
			"success": false,
			"error":   "Payment verification failed: " + err.Error(),
		})
		return
	}

	// 2. Success Response
	slog.Info("Plan successfully upgraded via payment verification",
		"gateway", gateway,
		"ref", payload.GatewayReference,
		"plan", payload.PlanName)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Subscription verified and upgraded successfully",
	})
}
