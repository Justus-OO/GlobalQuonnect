package payment

import (
	"context"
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

	var existingTx, existingStatus string
	err := config.DB.QueryRow(ctx, "SELECT id, status FROM billing_transactions WHERE idempotency_key = $1", req.IdempotencyKey).Scan(&existingTx, &existingStatus)
	if err == nil {
		slog.Warn("Idempotency conflict detected", "key", req.IdempotencyKey, "status", existingStatus)
		if existingStatus == "SUCCESS" {
			return nil, errors.New("payment already processed successfully")
		}
		return nil, errors.New("payment is already processing")
	}

	tx, err := config.DB.Begin(ctx)
	if err != nil {
		slog.Error("Failed to start DB transaction", "error", err)
		return nil, err
	}
	defer tx.Rollback(ctx)

	var internalRef string
	insertSQL := `
       INSERT INTO billing_transactions (user_id, purpose, metadata, amount, currency, gateway, idempotency_key, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
       RETURNING id
    `
	err = tx.QueryRow(ctx, insertSQL, req.UserID, req.Purpose, req.Metadata, req.Amount, req.Currency, selectedGateway, req.IdempotencyKey).Scan(&internalRef)
	if err != nil {
		slog.Error("Failed to create billing ledger entry", "userID", req.UserID, "error", err)
		return nil, err
	}
	req.Reference = internalRef

	// Log before external call
	slog.Info("Initializing external payment gateway", "gateway", selectedGateway, "ref", internalRef)
	res, err := provider.InitializePayment(ctx, req)
	if err != nil {
		slog.Error("External gateway initialization failed", "gateway", selectedGateway, "ref", internalRef, "error", err)
		return nil, err
	}

	_, err = tx.Exec(ctx, "UPDATE billing_transactions SET gateway_reference = $1 WHERE id = $2", res.GatewayReference, internalRef)
	if err != nil {
		slog.Error("Failed to update ledger with gateway reference", "ref", internalRef, "gatewayRef", res.GatewayReference, "error", err)
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		slog.Error("Failed to commit billing transaction", "ref", internalRef, "error", err)
		return nil, err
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

	// 1. Fetch transaction with a locked row (FOR UPDATE) to prevent race conditions
	// if multiple webhooks hit at the same time.
	var txID, entityID, purpose string
	var metadata []byte
	var status string
	err := config.DB.QueryRow(ctx, `
       SELECT id, user_id, purpose, metadata, status 
       FROM billing_transactions 
       WHERE gateway_reference = $1 
       FOR UPDATE
    `, gatewayRef).Scan(&txID, &entityID, &purpose, &metadata, &status)

	if err != nil {
		slog.Error("Transaction lookup failed for verification", "ref", gatewayRef, "error", err)
		return errors.New("transaction not found")
	}

	if status == "SUCCESS" {
		slog.Warn("Attempted to re-fulfill an already successful transaction", "txID", txID)
		return nil
	}

	// 2. Perform external verification with the provider
	isPaid, err := provider.VerifyPayment(ctx, gatewayRef)
	if err != nil {
		slog.Error("External gateway verification network error", "ref", gatewayRef, "error", err)
		return err
	}
	if !isPaid {
		slog.Warn("Verification rejected by provider", "ref", gatewayRef)
		return errors.New("payment not verified")
	}

	// 3. Atomically update system state
	dbTx, err := config.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer dbTx.Rollback(ctx)

	// Helper for robust JSON unmarshaling
	unmarshalMeta := func(target interface{}) error {
		if err := json.Unmarshal(metadata, target); err != nil {
			slog.Error("Metadata corruption in billing_transactions", "txID", txID, "error", err)
			return err
		}
		return nil
	}

	switch PaymentPurpose(purpose) {
	case PurposeSubscription:
		var meta struct {
			PlanID string `json:"plan_id"`
		}
		if err := unmarshalMeta(&meta); err != nil {
			return err
		}
		_, err = dbTx.Exec(ctx, "UPDATE users SET is_subscriber = true, subscription_plan = $1 WHERE id = $2", meta.PlanID, entityID)

	case PurposeCompanySubscription:
		var meta struct {
			CompanyID string `json:"company_id"`
			PlanName  string `json:"plan_name"`
		}
		if err := unmarshalMeta(&meta); err != nil {
			return err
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
			return err
		}
		_, err = dbTx.Exec(ctx, "UPDATE users SET credits = credits + $1 WHERE id = $2", meta.Credits, entityID)

	case PurposeActivation:
		_, err = dbTx.Exec(ctx, "UPDATE users SET is_activated = true WHERE id = $1", entityID)

	default:
		slog.Error("Unknown transaction purpose encountered", "purpose", purpose, "txID", txID)
		return errors.New("unknown transaction purpose")
	}

	if err != nil {
		slog.Error("Database update failed during fulfillment", "txID", txID, "error", err)
		return err
	}

	// 4. Finalize transaction status
	_, err = dbTx.Exec(ctx, "UPDATE billing_transactions SET status = 'SUCCESS', updated_at = NOW() WHERE id = $1", txID)
	if err != nil {
		slog.Error("Failed to update transaction status to SUCCESS", "txID", txID, "error", err)
		return err
	}

	if err := dbTx.Commit(ctx); err != nil {
		return err
	}

	slog.Info("Transaction successfully fulfilled", "txID", txID, "purpose", purpose)
	return nil
}

// Add this to your Stripe, Paystack, and Mpesa files
func (m *MpesaProvider) RefundPayment(ctx context.Context, gatewayRef string, amount float64) (bool, error) {
	// For now, return an error or false until you implement the gateway's refund API
	return false, errors.New("refund not yet implemented")
}
