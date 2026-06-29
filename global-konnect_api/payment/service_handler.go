package payment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"global-konnect-api/config" // Import dynamic config manager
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

// 1. Initialize Checkout (Idempotent, ACID Compliant & Dynamically Toggled)
func (s *Service) ProcessCheckout(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	// Ensure the gateway string is safely cast to our Enum
	selectedGateway := PaymentGateway(strings.ToUpper(string(req.Gateway)))

	provider, exists := s.Gateways[selectedGateway]
	if !exists {
		return nil, errors.New("unsupported payment gateway selected")
	}

	// ========================================================================
	// DYNAMIC KILL SWITCH: Check DB to see if this gateway is currently enabled
	// Key format expected in DB: "stripe_enabled", "paystack_enabled", etc.
	// ========================================================================
	gatewayToggleKey := fmt.Sprintf("%s_enabled", strings.ToLower(string(selectedGateway)))
	if config.Get(gatewayToggleKey, "true") == "false" {
		return nil, fmt.Errorf("the %s payment gateway is currently down for maintenance. Please choose another method", selectedGateway)
	}

	// 1. Idempotency Check (Prevent Double Charging)
	var existingTx, existingStatus string
	err := config.DB.QueryRow(ctx, "SELECT id, status FROM billing_transactions WHERE idempotency_key = $1", req.IdempotencyKey).Scan(&existingTx, &existingStatus)
	if err == nil {
		if existingStatus == "SUCCESS" {
			return nil, errors.New("payment already processed successfully")
		}
		if existingStatus == "PENDING" {
			return nil, errors.New("payment is already processing, please complete it or wait")
		}
	}

	// 2. Start Transaction
	tx, err := config.DB.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// 3. Create PENDING Ledger Entry
	var internalRef string
	insertSQL := `
       INSERT INTO billing_transactions (user_id, purpose, metadata, amount, currency, gateway, idempotency_key, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
       RETURNING id
    `
	err = tx.QueryRow(ctx, insertSQL, req.UserID, req.Purpose, req.Metadata, req.Amount, req.Currency, selectedGateway, req.IdempotencyKey).Scan(&internalRef)
	if err != nil {
		return nil, fmt.Errorf("failed to create transaction ledger: %w", err)
	}
	req.Reference = internalRef

	// 4. Initialize External Gateway
	res, err := provider.InitializePayment(ctx, req)
	if err != nil {
		return nil, fmt.Errorf("gateway initialization failed: %w", err)
	}

	// 5. Update Ledger with Gateway Ref
	_, err = tx.Exec(ctx, "UPDATE billing_transactions SET gateway_reference = $1 WHERE id = $2", res.GatewayReference, internalRef)
	if err != nil {
		return nil, err
	}

	// 6. Commit
	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return res, nil
}

// 2. Webhook / Verification Fulfillment (Leak-Proof Fulfiller)
func (s *Service) VerifyAndFulfill(ctx context.Context, gateway PaymentGateway, gatewayRef string) error {
	provider, exists := s.Gateways[gateway]
	if !exists {
		return errors.New("invalid gateway")
	}

	// 1. Check DB first to ensure we haven't already fulfilled this
	var txID, entityID, purpose string
	var metadata []byte
	var status string
	err := config.DB.QueryRow(ctx, `
       SELECT id, user_id, purpose, metadata, status 
       FROM billing_transactions WHERE gateway_reference = $1
    `, gatewayRef).Scan(&txID, &entityID, &purpose, &metadata, &status)

	if err != nil {
		return errors.New("transaction not found")
	}
	if status == "SUCCESS" {
		return nil // Already fulfilled, idempotent success
	}

	// 2. Ask Gateway for absolute truth
	isPaid, err := provider.VerifyPayment(ctx, gatewayRef)
	if err != nil {
		return fmt.Errorf("failed to verify with gateway: %w", err)
	}
	if !isPaid {
		return errors.New("payment is not verified as paid by the gateway")
	}

	// 3. ATOMIC FULFILLMENT: Ensure item delivery and ledger status update together
	dbTx, err := config.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer dbTx.Rollback(ctx)

	// Fulfill based on dynamic metadata purpose
	switch PaymentPurpose(purpose) {
	case PurposeSubscription:
		var meta struct {
			PlanID string `json:"plan_id"`
		}
		json.Unmarshal(metadata, &meta)
		_, err = dbTx.Exec(ctx, "UPDATE users SET is_premium = true, subscription_plan = $1 WHERE id = $2", meta.PlanID, entityID)

	case PurposeCompanySubscription:
		// Logic for upgrading the Recruiter Company Plan
		var meta struct {
			CompanyID string `json:"company_id"`
			PlanName  string `json:"plan_name"`
		}
		json.Unmarshal(metadata, &meta)
		_, err = dbTx.Exec(ctx, `
            UPDATE companies 
            SET subscription_plan = $1, 
                next_billing_date = NOW() + INTERVAL '1 month'
            WHERE id = $2
        `, meta.PlanName, meta.CompanyID)

	case PurposeCredits:
		var meta struct {
			Credits int `json:"credits"`
		}
		json.Unmarshal(metadata, &meta)
		_, err = dbTx.Exec(ctx, "UPDATE users SET credits = credits + $1 WHERE id = $2", meta.Credits, entityID)

	case PurposeActivation:
		_, err = dbTx.Exec(ctx, "UPDATE users SET is_activated = true WHERE id = $1", entityID)
	}

	if err != nil {
		return fmt.Errorf("failed to apply benefits: %w", err)
	}

	// 4. Mark Transaction Success
	// Note: updated_at removed to match your DB schema if you don't have that column
	_, err = dbTx.Exec(ctx, "UPDATE billing_transactions SET status = 'SUCCESS' WHERE id = $1", txID)
	if err != nil {
		return err
	}

	return dbTx.Commit(ctx)
}
