package payment

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strings"

	"global-konnect-api/config"
)

type Service struct {
	Gateways map[PaymentGateway]Provider
}

func NewPaymentService(stripe, paystack, mpesa Provider) *Service {
	return &Service{
		Gateways: map[PaymentGateway]Provider{
			GatewayStripe:   stripe,
			GatewayPaystack: paystack,
			GatewayMpesa:    mpesa,
		},
	}
}

func GetSupportedGateways(countryCode string) SupportedMethods {
	code := strings.ToUpper(countryCode)

	switch code {
	case "KE":
		return SupportedMethods{
			CountryCode: code,
			Gateways:    []PaymentGateway{GatewayMpesa, GatewayStripe, GatewayPaystack},
			Default:     GatewayMpesa,
		}
	case "NG", "GH", "ZA":
		return SupportedMethods{
			CountryCode: code,
			Gateways:    []PaymentGateway{GatewayPaystack, GatewayStripe},
			Default:     GatewayPaystack,
		}
	default:
		return SupportedMethods{
			CountryCode: code,
			Gateways:    []PaymentGateway{GatewayStripe},
			Default:     GatewayStripe,
		}
	}
}

func (s *Service) ProcessCheckout(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	selectedGateway := PaymentGateway(strings.ToUpper(req.Gateway))
	provider, exists := s.Gateways[selectedGateway]
	if !exists {
		slog.Error("Unsupported gateway requested", "gateway", req.Gateway)
		return nil, errors.New("unsupported payment gateway selected")
	}

	gatewayToggleKey := fmt.Sprintf("%s_enabled", strings.ToLower(string(selectedGateway)))
	if config.Get(gatewayToggleKey, "true") == "false" {
		slog.Warn("Payment rejected: gateway in maintenance", "gateway", selectedGateway)
		return nil, fmt.Errorf("the %s payment gateway is currently down for maintenance", selectedGateway)
	}

	// 1. Fast Idempotency Check (No Transaction Lock)
	var existingTx, existingStatus string
	err := config.DB.QueryRow(ctx, "SELECT id, status FROM billing_transactions WHERE idempotency_key = $1", req.IdempotencyKey).Scan(&existingTx, &existingStatus)
	if err == nil {
		slog.Warn("Idempotency conflict detected", "key", req.IdempotencyKey, "status", existingStatus)
		if existingStatus == "SUCCESS" {
			return nil, errors.New("payment already processed successfully")
		}
		return nil, errors.New("payment is already processing")
	} else if err != sql.ErrNoRows && err.Error() != "no rows in result set" {
		// Log actual database errors, ignoring the expected "not found" error
		slog.Error("Database error during idempotency check", "error", err)
	}

	// 2. Insert Pending Record (Atomic execution, NO open transaction held)
	var internalRef string
	insertSQL := `
       INSERT INTO billing_transactions (user_id, purpose, metadata, amount, currency, gateway, idempotency_key, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
       RETURNING id
    `
	err = config.DB.QueryRow(ctx, insertSQL, req.UserID, req.Purpose, req.Metadata, req.Amount, req.Currency, selectedGateway, req.IdempotencyKey).Scan(&internalRef)
	if err != nil {
		slog.Error("Failed to create billing ledger entry", "userID", req.UserID, "error", err)
		return nil, errors.New("failed to initialize internal billing record")
	}
	req.Reference = internalRef

	// 3. External Gateway Call (Slow Network Operation)
	// We are NOT holding a database transaction open here. The DB is completely free to handle other traffic.
	slog.Info("Initializing external payment gateway", "gateway", selectedGateway, "ref", internalRef)
	res, err := provider.InitializePayment(ctx, req)

	if err != nil {
		// 3a. Graceful failure recovery: Mark the DB record as FAILED so it doesn't stay PENDING forever
		slog.Error("External gateway initialization failed", "gateway", selectedGateway, "ref", internalRef, "error", err)
		_, dbErr := config.DB.Exec(ctx, "UPDATE billing_transactions SET status = 'FAILED', updated_at = NOW() WHERE id = $1", internalRef)
		if dbErr != nil {
			slog.Error("Failed to mark transaction as failed in DB", "ref", internalRef, "error", dbErr)
		}
		return nil, fmt.Errorf("payment gateway error: %v", err)
	}

	// 4. Update Gateway Reference on Success
	_, err = config.DB.Exec(ctx, "UPDATE billing_transactions SET gateway_reference = $1, updated_at = NOW() WHERE id = $2", res.GatewayReference, internalRef)
	if err != nil {
		slog.Error("Failed to update ledger with gateway reference", "ref", internalRef, "gatewayRef", res.GatewayReference, "error", err)
		return nil, errors.New("payment initialized but failed to sync reference")
	}

	slog.Info("Successfully initialized checkout", "gateway", selectedGateway, "ref", internalRef, "gatewayRef", res.GatewayReference)
	return res, nil
}

func (s *Service) VerifyAndFulfill(ctx context.Context, gateway PaymentGateway, gatewayRef string) error {
	provider, exists := s.Gateways[gateway]
	if !exists {
		slog.Error("Verification attempted for unknown gateway", "gateway", gateway)
		return errors.New("invalid gateway")
	}

	// 1. Initial "Dirty" Read (Fast Check)
	// We check if it's already fulfilled BEFORE making the slow network call to Stripe/M-Pesa.
	var initialStatus string
	err := config.DB.QueryRow(ctx, "SELECT status FROM billing_transactions WHERE gateway_reference = $1", gatewayRef).Scan(&initialStatus)
	if err != nil {
		slog.Error("Transaction lookup failed for initial verification", "ref", gatewayRef, "error", err)
		return errors.New("transaction not found")
	}

	if initialStatus == "SUCCESS" {
		slog.Info("Transaction already fulfilled successfully, skipping verification", "ref", gatewayRef)
		return nil
	}

	// 2. Perform External Verification (Slow Network Operation)
	// No DB transaction is open here. Webhooks won't lock up the DB.
	isPaid, err := provider.VerifyPayment(ctx, gatewayRef)
	if err != nil {
		// Pass through terminal errors (like ErrMpesaCancelled) so the worker can act on them
		slog.Error("External gateway verification network error", "ref", gatewayRef, "error", err)
		return err
	}
	if !isPaid {
		slog.Warn("Verification rejected by provider", "ref", gatewayRef)
		return errors.New("payment not verified")
	}

	// 3. Atomically Update System State (Double-Checked Locking Pattern)
	dbTx, err := config.DB.Begin(ctx)
	if err != nil {
		slog.Error("Failed to start fulfillment transaction", "error", err)
		return errors.New("internal server error during fulfillment")
	}
	defer dbTx.Rollback(ctx)

	// Lock the specific row for this transaction to prevent concurrent webhook processing
	var txID, entityID, purpose string
	var metadata []byte
	var lockedStatus string

	err = dbTx.QueryRow(ctx, `
       SELECT id, user_id, purpose, metadata, status 
       FROM billing_transactions 
       WHERE gateway_reference = $1 
       FOR UPDATE
    `, gatewayRef).Scan(&txID, &entityID, &purpose, &metadata, &lockedStatus)

	if err != nil {
		slog.Error("Failed to lock transaction row", "ref", gatewayRef, "error", err)
		return errors.New("failed to secure transaction lock")
	}

	// Double-Check: Did another concurrent process finish this while we were waiting on external API?
	if lockedStatus == "SUCCESS" {
		slog.Info("Concurrent fulfillment detected; transaction already SUCCESS. Aborting duplicate update.", "txID", txID)
		return nil
	}

	// Helper for robust JSON unmarshaling
	unmarshalMeta := func(target interface{}) error {
		if err := json.Unmarshal(metadata, target); err != nil {
			slog.Error("Metadata corruption in billing_transactions", "txID", txID, "error", err)
			return err
		}
		return nil
	}

	// 4. Apply Business Logic safely based on purpose
	switch PaymentPurpose(purpose) {
	case PurposeSubscription:
		var meta struct {
			PlanID string `json:"plan_id"`
		}
		if err := unmarshalMeta(&meta); err != nil {
			return fmt.Errorf("failed to unmarshal sub metadata: %w", err)
		}
		_, err = dbTx.Exec(ctx, "UPDATE users SET is_subscriber = true, subscription_plan = $1 WHERE id = $2", meta.PlanID, entityID)

	case PurposeCompanySubscription:
		var meta struct {
			CompanyID string `json:"company_id"`
			PlanName  string `json:"plan_name"`
		}
		if err := unmarshalMeta(&meta); err != nil {
			return fmt.Errorf("failed to unmarshal company sub metadata: %w", err)
		}
		_, err = dbTx.Exec(ctx, `
            UPDATE companies 
            SET subscription_plan = $1, next_billing_date = NOW() + INTERVAL '1 month'
            WHERE id = $2
        `, meta.PlanName, meta.CompanyID)

	case PurposeCredits:
		var meta struct {
			Credits int `json:"credits"`
		}
		if err := unmarshalMeta(&meta); err != nil {
			return fmt.Errorf("failed to unmarshal credits metadata: %w", err)
		}
		// Added sanity check: Ensure credits increment is positive
		if meta.Credits <= 0 {
			return errors.New("invalid credit amount in metadata")
		}
		_, err = dbTx.Exec(ctx, "UPDATE users SET credits = credits + $1 WHERE id = $2", meta.Credits, entityID)

	case PurposeActivation:
		_, err = dbTx.Exec(ctx, "UPDATE users SET is_activated = true WHERE id = $1", entityID)

	default:
		slog.Error("Unknown transaction purpose encountered", "purpose", purpose, "txID", txID)
		return errors.New("unknown transaction purpose")
	}

	if err != nil {
		slog.Error("Database logic update failed during fulfillment", "txID", txID, "error", err)
		return fmt.Errorf("failed to apply business rules: %w", err)
	}

	// 5. Finalize transaction status
	_, err = dbTx.Exec(ctx, "UPDATE billing_transactions SET status = 'SUCCESS', updated_at = NOW() WHERE id = $1", txID)
	if err != nil {
		slog.Error("Failed to update transaction status to SUCCESS", "txID", txID, "error", err)
		return fmt.Errorf("failed to finalize transaction status: %w", err)
	}

	// 6. Commit transaction
	if err := dbTx.Commit(ctx); err != nil {
		slog.Error("Failed to commit fulfillment transaction", "txID", txID, "error", err)
		return errors.New("database commit failed")
	}

	slog.Info("Transaction successfully fulfilled", "txID", txID, "purpose", purpose)
	return nil
}
func (s *Service) GetUserTransactions(ctx context.Context, userID string) ([]map[string]interface{}, error) {
	query := `
       SELECT id, purpose, amount, currency, gateway, COALESCE(gateway_reference, ''), status, TO_CHAR(created_at, 'YYYY-MM-DD') as date
       FROM billing_transactions
       WHERE user_id = $1
       ORDER BY created_at DESC
    `
	rows, err := config.DB.Query(ctx, query, userID)
	if err != nil {
		slog.Error("Failed to fetch user transactions", "userID", userID, "error", err)
		return nil, err
	}
	defer rows.Close()

	var transactions []map[string]interface{}
	for rows.Next() {
		var id, purpose, currency, gateway, gatewayRef, status, date string
		var amount float64
		if err := rows.Scan(&id, &purpose, &amount, &currency, &gateway, &gatewayRef, &status, &date); err != nil {
			slog.Error("Error scanning transaction row", "error", err)
			continue
		}
		transactions = append(transactions, map[string]interface{}{
			"id":                id,
			"purpose":           purpose,
			"plan":              purpose,
			"amount":            fmt.Sprintf("$%.2f", amount),
			"raw_amount":        amount,
			"currency":          currency,
			"gateway":           gateway,
			"gateway_reference": gatewayRef,
			"status":            status,
			"date":              date,
		})
	}

	if err = rows.Err(); err != nil {
		slog.Error("Cursor error while iterating transactions", "error", err)
		return nil, err
	}

	return transactions, nil
}
