package payment

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strings"

	"global-konnect-api/config"

	"github.com/stripe/stripe-go/v76"
	"github.com/stripe/stripe-go/v76/paymentintent"
	"github.com/stripe/stripe-go/v76/refund"
)

type StripeProvider struct{}

func NewStripeProvider() *StripeProvider {
	return &StripeProvider{}
}

// 🚀 Helper to map Stripe errors for user-friendly reporting
func mapStripeError(err error) error {
	if stripeErr, ok := err.(*stripe.Error); ok {
		switch stripeErr.Type {
		case stripe.ErrorTypeCard:
			return fmt.Errorf("card declined: %s", stripeErr.Msg)
		case stripe.ErrorTypeInvalidRequest:
			return fmt.Errorf("invalid payment parameters: %s", stripeErr.Msg)
		}
	}
	return err
}

func (s *StripeProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	secretKey := config.Get("STRIPE_API_SECRET", "")
	if secretKey == "" {
		slog.Error("Stripe Gateway misconfigured: missing API key")
		return nil, errors.New("stripe gateway misconfigured")
	}
	stripe.Key = secretKey

	// 1. Sanitize Amount (Stripe only accepts integers)
	if req.Amount <= 0 {
		return nil, errors.New("invalid amount: must be greater than zero")
	}
	amountInCents := int64(req.Amount * 100)

	params := &stripe.PaymentIntentParams{
		Amount:             stripe.Int64(amountInCents),
		Currency:           stripe.String(strings.ToLower(req.Currency)),
		PaymentMethodTypes: stripe.StringSlice([]string{"card"}),
		Metadata: map[string]string{
			"internal_reference": req.Reference,
		},
		// 🚀 Essential for Stripe-side idempotency in case of network retries
		Params: stripe.Params{
			IdempotencyKey: stripe.String(req.IdempotencyKey),
		},
	}

	// 2. Attach Receipt Email if available
	if req.Email != "" {
		params.ReceiptEmail = stripe.String(req.Email)
	}

	pi, err := paymentintent.New(params)
	if err != nil {
		slog.Error("Stripe PaymentIntent failed", "reference", req.Reference, "error", err)
		return nil, mapStripeError(err)
	}

	slog.Info("Stripe PaymentIntent created", "intentID", pi.ID, "reference", req.Reference)

	return &PaymentResponse{
		GatewayReference: pi.ID,
		ActionURL:        pi.ClientSecret, // This is the 'secret' sent to frontend for Elements
		IsImmediate:      false,           // Needs frontend JS to confirm
	}, nil
}

func (s *StripeProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	secretKey := config.Get("STRIPE_API_SECRET", "")
	stripe.Key = secretKey

	// Fetch current state of the intent
	pi, err := paymentintent.Get(gatewayRef, nil)
	if err != nil {
		slog.Error("Stripe verification failed", "intentID", gatewayRef, "error", err)
		return false, mapStripeError(err)
	}

	// 🚀 Check for Succeeded (Terminal Success)
	if pi.Status == stripe.PaymentIntentStatusSucceeded {
		return true, nil
	}

	// 🚀 Explicitly handle Canceled or Failed statuses for the reconciliation worker
	if pi.Status == stripe.PaymentIntentStatusCanceled {
		slog.Warn("Stripe transaction was canceled by user/system", "intentID", gatewayRef)
		return false, nil
	}

	slog.Info("Stripe status checked", "intentID", gatewayRef, "status", pi.Status)
	return false, nil
}

func (s *StripeProvider) RefundPayment(ctx context.Context, gatewayRef string, amount float64) (bool, error) {
	secretKey := config.Get("STRIPE_API_SECRET", "")
	stripe.Key = secretKey

	slog.Info("Initiating Stripe refund", "intentID", gatewayRef, "amount", amount)

	params := &stripe.RefundParams{
		PaymentIntent: stripe.String(gatewayRef),
		// 🚀 Force an idempotency key based on the intent ID so retrying the refund
		// doesn't cause a double-refund mistake on the customer's card.
		Params: stripe.Params{
			IdempotencyKey: stripe.String(fmt.Sprintf("refund_%s", gatewayRef)),
		},
	}

	if amount > 0 {
		params.Amount = stripe.Int64(int64(amount * 100))
	}

	re, err := refund.New(params)
	if err != nil {
		slog.Error("Stripe refund failed", "intentID", gatewayRef, "error", err)
		return false, mapStripeError(err)
	}

	isRefunded := re.Status == stripe.RefundStatusSucceeded

	slog.Info("Stripe refund processed", "refundID", re.ID, "status", re.Status)

	return isRefunded, nil
}
