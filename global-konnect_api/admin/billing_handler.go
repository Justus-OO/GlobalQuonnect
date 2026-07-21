package admin

import (
	"bytes"
	"context"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func GetBillingDashboard(c *gin.Context) {
	transactions, err := fetchBillingTransactions(c.Query("search"), c.Query("category"), c.Query("status"), 100)
	if err != nil {
		fmt.Printf("[ADMIN BILLING TX ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load transactions"})
		return
	}

	subscriptions, err := fetchBillingSubscriptions(c.Query("search"), c.Query("status"), 100)
	if err != nil {
		fmt.Printf("[ADMIN BILLING SUB ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load subscriptions"})
		return
	}

	plans, err := fetchPricingPlans(false)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load pricing plans"})
		return
	}

	logs, err := fetchGatewayLogs(50)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load gateway logs"})
		return
	}

	c.JSON(http.StatusOK, BillingDashboardResponse{
		KPIs:          buildBillingKPIs(transactions, subscriptions),
		Transactions:  transactions,
		Subscriptions: subscriptions,
		PricingPlans:  plans,
		GatewayLogs:   logs,
	})
}

func ListBillingTransactions(c *gin.Context) {
	transactions, err := fetchBillingTransactions(c.Query("search"), c.Query("category"), c.Query("status"), 250)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load transactions"})
		return
	}
	c.JSON(http.StatusOK, transactions)
}

func CreateBillingTransaction(c *gin.Context) {
	var input CreateTransactionInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Amount is required"})
		return
	}

	if input.Currency == "" {
		input.Currency = "USD"
	}
	if input.Method == "" {
		input.Method = BillingMethodStripe
	}
	if input.Status == "" {
		input.Status = string(BillingTransactionPending)
	}
	if input.Category == "" {
		input.Category = BillingCategorySaaSLicense
	}
	if !validBillingStatus(BillingTransactionStatus(input.Status)) || !validBillingMethod(input.Method) || !validBillingCategory(input.Category) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid transaction status, method, or category"})
		return
	}

	id := uuid.NewString()
	_, err := config.DB.Exec(context.Background(), `
		INSERT INTO admin_billing_transactions (
			id, gateway_id, user_id, company_id, amount_cents, currency, method, status, category, description
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, id, input.GatewayID, nullableUUID(input.UserID), nullableUUID(input.CompanyID), moneyToCents(input.Amount), strings.ToUpper(input.Currency), input.Method, input.Status, input.Category, input.Description)
	if err != nil {
		fmt.Printf("[ADMIN TX CREATE ERROR] %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create transaction"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "id": id})
}

func GetBillingTransaction(c *gin.Context) {
	transactions, err := fetchBillingTransactions("", "", "", 1, c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load transaction"})
		return
	}
	if len(transactions) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transaction not found"})
		return
	}
	c.JSON(http.StatusOK, transactions[0])
}

func RefundBillingTransaction(c *gin.Context) {
	txID := c.Param("id")
	var input RefundTransactionInput
	_ = c.ShouldBindJSON(&input)

	res, err := config.DB.Exec(context.Background(), `
		UPDATE admin_billing_transactions
		SET status = 'Refunded',
			refunded_at = NOW(),
			updated_at = NOW(),
			raw_payload = raw_payload || jsonb_build_object('refundReason', $2, 'refundAmount', $3::numeric)
		WHERE id = $1 AND status = 'Success'
	`, txID, strings.TrimSpace(input.Reason), nullableFloat(input.Amount))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refund transaction"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "Only successful transactions can be refunded"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Transaction refunded"})
}

func BulkBillingTransactions(c *gin.Context) {
	var input BulkBillingActionInput
	if err := c.ShouldBindJSON(&input); err != nil || len(input.IDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Transaction IDs and action are required"})
		return
	}

	switch strings.ToLower(strings.TrimSpace(input.Action)) {
	case "refund":
		res, err := config.DB.Exec(context.Background(), `
			UPDATE admin_billing_transactions
			SET status = 'Refunded', refunded_at = NOW(), updated_at = NOW()
			WHERE id = ANY($1) AND status = 'Success'
		`, input.IDs)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refund selected transactions"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"success": true, "updated": res.RowsAffected()})
	case "export":
		exportTransactionsCSV(c, input.IDs)
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unsupported bulk billing action"})
	}
}

func ExportBillingLedger(c *gin.Context) {
	exportTransactionsCSV(c, nil)
}

func ListBillingSubscriptions(c *gin.Context) {
	subscriptions, err := fetchBillingSubscriptions(c.Query("search"), c.Query("status"), 250)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load subscriptions"})
		return
	}
	c.JSON(http.StatusOK, subscriptions)
}

func GetBillingSubscription(c *gin.Context) {
	subscriptions, err := fetchBillingSubscriptions("", "", 1, c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load subscription"})
		return
	}
	if len(subscriptions) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Subscription not found"})
		return
	}
	c.JSON(http.StatusOK, subscriptions[0])
}

func UpdateSubscriptionPlan(c *gin.Context) {
	companyID := c.Param("id")
	var input UpdateSubscriptionPlanInput
	if err := c.ShouldBindJSON(&input); err != nil || strings.TrimSpace(input.Tier) == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Plan tier is required"})
		return
	}

	res, err := config.DB.Exec(context.Background(), `
		UPDATE companies
		SET subscription_plan = $1, next_billing_date = COALESCE(next_billing_date, NOW() + INTERVAL '30 days')
		WHERE id = $2
	`, strings.TrimSpace(input.Tier), companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update subscription plan"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Company subscription not found"})
		return
	}

	auditSubscriptionAction(c, companyID, "plan_changed", input)
	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Subscription plan updated"})
}

func GrantSubscriptionCredits(c *gin.Context) {
	companyID := c.Param("id")
	var input GrantCreditsInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid credit payload"})
		return
	}
	if input.JobCredits < 0 || input.AITokens < 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Credits cannot be negative"})
		return
	}

	res, err := config.DB.Exec(context.Background(), `
		UPDATE companies
		SET job_quota_max = job_quota_max + $1,
			ai_tokens_max = ai_tokens_max + $2
		WHERE id = $3
	`, input.JobCredits, input.AITokens, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to grant credits"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Company subscription not found"})
		return
	}

	auditSubscriptionAction(c, companyID, "credits_granted", input)
	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Credits granted"})
}

func CancelBillingSubscription(c *gin.Context) {
	companyID := c.Param("id")
	res, err := config.DB.Exec(context.Background(), `
		UPDATE companies
		SET subscription_plan = 'Canceled',
			next_billing_date = NULL,
			job_quota_max = GREATEST(job_quota_used, 0),
			ai_tokens_max = GREATEST(ai_tokens_used, 0)
		WHERE id = $1
	`, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to cancel subscription"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Company subscription not found"})
		return
	}

	auditSubscriptionAction(c, companyID, "subscription_canceled", gin.H{})
	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Subscription canceled"})
}

func ListPricingPlans(c *gin.Context) {
	includeInactive := strings.EqualFold(c.Query("includeInactive"), "true")
	plans, err := fetchPricingPlans(includeInactive)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load pricing plans"})
		return
	}
	c.JSON(http.StatusOK, plans)
}

func CreatePricingPlan(c *gin.Context) {
	var input UpsertPricingPlanInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Plan name is required"})
		return
	}

	plan, err := savePricingPlan("", input)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create pricing plan"})
		return
	}
	c.JSON(http.StatusCreated, plan)
}

func UpdatePricingPlan(c *gin.Context) {
	var input UpsertPricingPlanInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid pricing plan payload"})
		return
	}

	plan, err := savePricingPlan(c.Param("id"), input)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update pricing plan"})
		return
	}
	c.JSON(http.StatusOK, plan)
}

func DeactivatePricingPlan(c *gin.Context) {
	res, err := config.DB.Exec(context.Background(), "UPDATE admin_pricing_plans SET is_active = false, updated_at = NOW() WHERE id = $1", c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to deactivate pricing plan"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Pricing plan not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true})
}

func ListGatewayLogs(c *gin.Context) {
	logs, err := fetchGatewayLogs(200)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load gateway logs"})
		return
	}
	c.JSON(http.StatusOK, logs)
}

func RecordGatewayEvent(c *gin.Context) {
	var input GatewayEventInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Gateway and event type are required"})
		return
	}
	if input.Status == 0 {
		input.Status = http.StatusOK
	}
	if input.Payload == nil {
		input.Payload = map[string]interface{}{}
	}
	payload, _ := json.Marshal(input.Payload)

	id := uuid.NewString()
	_, err := config.DB.Exec(context.Background(), `
		INSERT INTO admin_gateway_events (id, gateway, event_type, status_code, payload, processed, error_message)
		VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
	`, id, input.Gateway, input.Type, input.Status, string(payload), input.Processed, input.Error)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to record gateway event"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "id": id})
}

func ReplayGatewayEvent(c *gin.Context) {
	res, err := config.DB.Exec(context.Background(), `
		UPDATE admin_gateway_events
		SET processed = false, error_message = '', updated_at = NOW()
		WHERE id = $1
	`, c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to queue webhook replay"})
		return
	}
	if res.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Gateway event not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Gateway event queued for replay"})
}

func fetchBillingTransactions(search string, category string, status string, limit int, ids ...string) ([]BillingTransaction, error) {
	whereParts := []string{"1=1"}
	args := []interface{}{}
	argID := 1

	if len(ids) > 0 && ids[0] != "" {
		whereParts = append(whereParts, fmt.Sprintf("t.id = $%d", argID))
		args = append(args, ids[0])
		argID++
	}
	if strings.TrimSpace(search) != "" {
		whereParts = append(whereParts, fmt.Sprintf("(u.full_name ILIKE $%d OR c.name ILIKE $%d OR t.id::text ILIKE $%d OR t.gateway_id ILIKE $%d)", argID, argID, argID, argID))
		args = append(args, "%"+strings.TrimSpace(search)+"%")
		argID++
	}
	if category != "" && !strings.EqualFold(category, "All Categories") {
		whereParts = append(whereParts, fmt.Sprintf("t.category = $%d", argID))
		args = append(args, category)
		argID++
	}
	if status != "" && !strings.EqualFold(status, "All Statuses") {
		whereParts = append(whereParts, fmt.Sprintf("t.status = $%d", argID))
		args = append(args, status)
		argID++
	}

	query := fmt.Sprintf(`
		SELECT
			t.id::text,
			t.gateway_id,
			COALESCE(NULLIF(u.full_name, ''), 'Unknown User') AS user_name,
			COALESCE(NULLIF(c.name, ''), 'Direct Customer') AS company_name,
			t.amount_cents,
			t.currency,
			t.method,
			t.status,
			TO_CHAR(t.created_at, 'Mon DD, YYYY HH12:MI AM') AS tx_date,
			t.category
		FROM admin_billing_transactions t
		LEFT JOIN users u ON u.id = t.user_id
		LEFT JOIN companies c ON c.id = t.company_id
		WHERE %s
		ORDER BY t.created_at DESC
		LIMIT %d
	`, strings.Join(whereParts, " AND "), limit)

	rows, err := config.DB.Query(context.Background(), query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	transactions := []BillingTransaction{}
	for rows.Next() {
		var tx BillingTransaction
		var amountCents int64
		if err := rows.Scan(&tx.ID, &tx.GatewayID, &tx.User, &tx.Company, &amountCents, &tx.Currency, &tx.Method, &tx.Status, &tx.Date, &tx.Category); err != nil {
			return nil, err
		}
		tx.Amount = centsToMoney(amountCents)
		transactions = append(transactions, tx)
	}
	return transactions, rows.Err()
}

func fetchBillingSubscriptions(search string, status string, limit int, ids ...string) ([]BillingSubscription, error) {
	whereParts := []string{"1=1"}
	args := []interface{}{}
	argID := 1

	if len(ids) > 0 && ids[0] != "" {
		whereParts = append(whereParts, fmt.Sprintf("c.id = $%d", argID))
		args = append(args, ids[0])
		argID++
	}
	if strings.TrimSpace(search) != "" {
		whereParts = append(whereParts, fmt.Sprintf("(c.name ILIKE $%d OR u.full_name ILIKE $%d)", argID, argID))
		args = append(args, "%"+strings.TrimSpace(search)+"%")
		argID++
	}

	query := fmt.Sprintf(`
		SELECT
			c.id::text,
			COALESCE(NULLIF(u.full_name, ''), 'Account Owner') AS user_name,
			COALESCE(NULLIF(c.name, ''), 'Company') AS company_name,
			COALESCE(c.subscription_plan, 'Startup') AS tier,
			COALESCE(TO_CHAR(c.next_billing_date, 'YYYY-MM-DD'), 'N/A') AS renewal_date,
			COALESCE(c.job_quota_used, 0)::int,
			COALESCE(c.job_quota_max, 0)::int,
			COALESCE(job_counts.jobs_posted, 0)::int
		FROM companies c
		LEFT JOIN users u ON u.company_id = c.id
		LEFT JOIN (
			SELECT company_id, COUNT(*)::int AS jobs_posted
			FROM jobs
			GROUP BY company_id
		) job_counts ON job_counts.company_id = c.id
		WHERE %s
		ORDER BY c.created_at DESC
		LIMIT %d
	`, strings.Join(whereParts, " AND "), limit)

	rows, err := config.DB.Query(context.Background(), query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	subscriptions := []BillingSubscription{}
	for rows.Next() {
		var sub BillingSubscription
		var jobLimit int
		var jobQuotaUsed int
		if err := rows.Scan(&sub.ID, &sub.User, &sub.Company, &sub.Tier, &sub.RenewalDate, &jobQuotaUsed, &jobLimit, &sub.JobsPosted); err != nil {
			return nil, err
		}
		sub.Status = deriveSubscriptionStatus(sub.Tier, sub.RenewalDate)
		if status != "" && !strings.EqualFold(status, "All Statuses") && string(sub.Status) != status {
			continue
		}
		sub.MRR = planMRR(sub.Tier)
		if strings.EqualFold(sub.Tier, "Enterprise") || jobLimit <= 0 {
			sub.JobLimit = "Unlimited"
		} else {
			sub.JobLimit = jobLimit
		}
		sub.HealthScore = subscriptionHealth(sub.Status, jobQuotaUsed, jobLimit)
		subscriptions = append(subscriptions, sub)
	}
	return subscriptions, rows.Err()
}

func fetchPricingPlans(includeInactive bool) ([]PricingPlan, error) {
	where := "WHERE is_active = true"
	if includeInactive {
		where = ""
	}
	rows, err := config.DB.Query(context.Background(), fmt.Sprintf(`
		SELECT id::text, name, price_cents, currency, billing_interval, job_limit, ai_token_limit, features, is_popular, is_active
		FROM admin_pricing_plans
		%s
		ORDER BY price_cents ASC
	`, where))
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	plans := []PricingPlan{}
	for rows.Next() {
		var plan PricingPlan
		var priceCents int64
		var featuresBytes []byte
		if err := rows.Scan(&plan.ID, &plan.Name, &priceCents, &plan.Currency, &plan.BillingInterval, &plan.JobLimit, &plan.AITokenLimit, &featuresBytes, &plan.IsPopular, &plan.IsActive); err != nil {
			return nil, err
		}
		plan.Price = centsToMoney(priceCents)
		_ = json.Unmarshal(featuresBytes, &plan.Features)
		plans = append(plans, plan)
	}
	return plans, rows.Err()
}

func fetchGatewayLogs(limit int) ([]GatewayLog, error) {
	rows, err := config.DB.Query(context.Background(), `
		SELECT id::text, gateway, event_type, status_code, TO_CHAR(created_at, 'HH24:MI:SS'), processed, error_message
		FROM admin_gateway_events
		ORDER BY created_at DESC
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	logs := []GatewayLog{}
	for rows.Next() {
		var log GatewayLog
		if err := rows.Scan(&log.ID, &log.Gateway, &log.Type, &log.Status, &log.Time, &log.Processed, &log.Error); err != nil {
			return nil, err
		}
		logs = append(logs, log)
	}
	return logs, rows.Err()
}

func savePricingPlan(id string, input UpsertPricingPlanInput) (PricingPlan, error) {
	if input.Currency == "" {
		input.Currency = "USD"
	}
	if input.BillingInterval == "" {
		input.BillingInterval = "monthly"
	}
	isActive := true
	if input.IsActive != nil {
		isActive = *input.IsActive
	}
	features, _ := json.Marshal(input.Features)
	if id == "" {
		id = uuid.NewString()
	}

	var saved PricingPlan
	var priceCents int64
	var featuresBytes []byte
	err := config.DB.QueryRow(context.Background(), `
		INSERT INTO admin_pricing_plans (id, name, price_cents, currency, billing_interval, job_limit, ai_token_limit, features, is_popular, is_active)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
		ON CONFLICT (id) DO UPDATE SET
			name = EXCLUDED.name,
			price_cents = EXCLUDED.price_cents,
			currency = EXCLUDED.currency,
			billing_interval = EXCLUDED.billing_interval,
			job_limit = EXCLUDED.job_limit,
			ai_token_limit = EXCLUDED.ai_token_limit,
			features = EXCLUDED.features,
			is_popular = EXCLUDED.is_popular,
			is_active = EXCLUDED.is_active,
			updated_at = NOW()
		RETURNING id::text, name, price_cents, currency, billing_interval, job_limit, ai_token_limit, features, is_popular, is_active
	`, id, strings.TrimSpace(input.Name), moneyToCents(input.Price), strings.ToUpper(input.Currency), input.BillingInterval, input.JobLimit, input.AITokenLimit, string(features), input.IsPopular, isActive).Scan(
		&saved.ID, &saved.Name, &priceCents, &saved.Currency, &saved.BillingInterval, &saved.JobLimit, &saved.AITokenLimit, &featuresBytes, &saved.IsPopular, &saved.IsActive,
	)
	if err != nil {
		return PricingPlan{}, err
	}

	saved.Price = centsToMoney(priceCents)
	_ = json.Unmarshal(featuresBytes, &saved.Features)
	return saved, nil
}

func seedDefaultPricingPlans() error {
	defaults := []UpsertPricingPlanInput{
		{Name: "Startup", Price: 49, Currency: "USD", BillingInterval: "monthly", JobLimit: intPtr(5), AITokenLimit: 10000, Features: []string{"Basic Analytics", "Email Support", "Standard Visibility"}, IsActive: boolPtr(true)},
		{Name: "Growth", Price: 149, Currency: "USD", BillingInterval: "monthly", JobLimit: intPtr(20), AITokenLimit: 50000, Features: []string{"AI Screening Engine", "Priority Support", "Featured Listings", "Team Accounts"}, IsPopular: true, IsActive: boolPtr(true)},
		{Name: "Enterprise", Price: 0, Currency: "USD", BillingInterval: "monthly", JobLimit: nil, AITokenLimit: 250000, Features: []string{"Dedicated Account Manager", "Custom API Access", "White-labeling", "SLA Guarantee"}, IsActive: boolPtr(true)},
	}
	for _, plan := range defaults {
		exists := false
		if err := config.DB.QueryRow(context.Background(), "SELECT EXISTS(SELECT 1 FROM admin_pricing_plans WHERE name = $1)", plan.Name).Scan(&exists); err != nil {
			return err
		}
		if !exists {
			if _, err := savePricingPlan("", plan); err != nil {
				return err
			}
		}
	}
	return nil
}

func exportTransactionsCSV(c *gin.Context, ids []string) {
	where := "1=1"
	args := []interface{}{}
	if len(ids) > 0 {
		where = "t.id = ANY($1)"
		args = append(args, ids)
	}
	rows, err := config.DB.Query(context.Background(), fmt.Sprintf(`
		SELECT t.id::text, t.gateway_id, COALESCE(u.full_name, ''), COALESCE(c.name, ''), t.amount_cents, t.currency, t.method, t.status, t.category, TO_CHAR(t.created_at, 'YYYY-MM-DD HH24:MI:SS')
		FROM admin_billing_transactions t
		LEFT JOIN users u ON u.id = t.user_id
		LEFT JOIN companies c ON c.id = t.company_id
		WHERE %s
		ORDER BY t.created_at DESC
	`, where), args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to export ledger"})
		return
	}
	defer rows.Close()

	var buffer bytes.Buffer
	writer := csv.NewWriter(&buffer)
	_ = writer.Write([]string{"ID", "Gateway ID", "User", "Company", "Amount", "Currency", "Method", "Status", "Category", "Date"})
	for rows.Next() {
		var id, gatewayID, user, company, currency, method, status, category, date string
		var amountCents int64
		if err := rows.Scan(&id, &gatewayID, &user, &company, &amountCents, &currency, &method, &status, &category, &date); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to export ledger"})
			return
		}
		_ = writer.Write([]string{id, gatewayID, user, company, fmt.Sprintf("%.2f", centsToMoney(amountCents)), currency, method, status, category, date})
	}
	writer.Flush()

	c.Header("Content-Type", "text/csv")
	c.Header("Content-Disposition", `attachment; filename="billing-ledger.csv"`)
	c.Data(http.StatusOK, "text/csv", buffer.Bytes())
}

func auditSubscriptionAction(c *gin.Context, companyID string, action string, details interface{}) {
	actorID := ""
	if raw, exists := c.Get("userID"); exists {
		actorID = fmt.Sprintf("%v", raw)
	}
	detailBytes, _ := json.Marshal(details)
	if _, err := config.DB.Exec(context.Background(), `
		INSERT INTO admin_subscription_audit (id, company_id, action, actor_id, details)
		VALUES ($1, $2, $3, $4, $5::jsonb)
	`, uuid.NewString(), companyID, action, nullableUUID(actorID), string(detailBytes)); err != nil {
		fmt.Printf("[ADMIN SUB AUDIT ERROR] %v\n", err)
	}
}

func buildBillingKPIs(transactions []BillingTransaction, subscriptions []BillingSubscription) BillingKPIs {
	var mrr float64
	activeCount := 0
	for _, sub := range subscriptions {
		if sub.Status == SubscriptionStatusActive {
			mrr += sub.MRR
			activeCount++
		}
	}

	var failed30d float64
	for _, tx := range transactions {
		if tx.Status == BillingTransactionFailed {
			failed30d += convertToBaseCurrency(tx.Amount, tx.Currency)
		}
	}

	arpu := 0.0
	if activeCount > 0 {
		arpu = mrr / float64(activeCount)
	}

	baseSymbol := strings.ToUpper(config.Get("CURRENCY_SYMBOL", "USD"))
	conversionRate := config.GetFloat("FX_RATE_USD_TO_KES", 130)

	return BillingKPIs{
		MRR:                 fmt.Sprintf("%s %s", baseSymbol, compactMoney(convertToBaseCurrency(mrr, "USD", conversionRate))),
		ARPU:                fmt.Sprintf("%s %s", baseSymbol, commaInt(int(convertToBaseCurrency(arpu, "USD", conversionRate)))),
		FailedPayments30d:   fmt.Sprintf("%s %s", baseSymbol, compactMoney(failed30d)),
		ActiveSubscriptions: commaInt(activeCount),
	}
}

func deriveSubscriptionStatus(tier string, renewalDate string) SubscriptionStatus {
	if strings.EqualFold(tier, "Canceled") {
		return SubscriptionStatusCanceled
	}
	if renewalDate == "N/A" {
		return SubscriptionStatusActive
	}
	parsed, err := time.Parse("2006-01-02", renewalDate)
	if err == nil && parsed.Before(time.Now().Add(-24*time.Hour)) {
		return SubscriptionStatusPastDue
	}
	return SubscriptionStatusActive
}

func subscriptionHealth(status SubscriptionStatus, used int, limit int) int {
	if status == SubscriptionStatusCanceled {
		return 10
	}
	if status == SubscriptionStatusPastDue {
		return 45
	}
	if limit <= 0 {
		return 98
	}
	usage := float64(used) / float64(limit)
	switch {
	case usage >= 1:
		return 70
	case usage >= 0.85:
		return 82
	default:
		return 95
	}
}

func planMRR(tier string) float64 {
	switch strings.ToLower(tier) {
	case "enterprise":
		return 499
	case "growth":
		return 149
	case "startup":
		return 49
	case "canceled":
		return 0
	default:
		return 49
	}
}

func validBillingStatus(status BillingTransactionStatus) bool {
	return status == BillingTransactionSuccess || status == BillingTransactionFailed || status == BillingTransactionRefunded || status == BillingTransactionPending
}

func validBillingMethod(method BillingMethod) bool {
	return method == BillingMethodMPesa || method == BillingMethodStripe || method == BillingMethodPayPal
}

func validBillingCategory(category BillingCategory) bool {
	return category == BillingCategorySaaSLicense || category == BillingCategoryPayPerPost || category == BillingCategoryAICredits || category == BillingCategoryBoost
}

func moneyToCents(amount float64) int64 {
	return int64(amount * 100)
}

func centsToMoney(cents int64) float64 {
	return float64(cents) / 100
}

func nullableFloat(value *float64) interface{} {
	if value == nil {
		return nil
	}
	return *value
}

func convertToBaseCurrency(amount float64, currency string, rates ...float64) float64 {
	rate := config.GetFloat("FX_RATE_USD_TO_KES", 130)
	if len(rates) > 0 {
		rate = rates[0]
	}

	switch strings.ToUpper(currency) {
	case "KES":
		return amount
	case "USD":
		return amount * rate
	default:
		return amount
	}
}

func compactMoney(value float64) string {
	if value >= 1000000 {
		return fmt.Sprintf("%.2fM", value/1000000)
	}
	if value >= 1000 {
		return fmt.Sprintf("%.0fk", value/1000)
	}
	return commaInt(int(value))
}

func intPtr(value int) *int {
	return &value
}

func boolPtr(value bool) *bool {
	return &value
}
