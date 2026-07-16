package payment

import (
	"context"
	"errors"
	"log/slog"
	"strings"

	"global-konnect-api/config"

	"github.com/stripe/stripe-go/v76"
	"github.com/stripe/stripe-go/v76/paymentintent"
)

type StripeProvider struct{}

func NewStripeProvider() *StripeProvider {
	return &StripeProvider{}
}

func (s *StripeProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	secretKey := config.Get("STRIPE_API_SECRET", "")
	if secretKey == "" {
		return nil, errors.New("stripe gateway misconfigured")
	}
	stripe.Key = secretKey

	params := &stripe.PaymentIntentParams{
		Amount:   stripe.Int64(int64(req.Amount * 100)),
		Currency: stripe.String(strings.ToLower(req.Currency)),
		Metadata: map[string]string{
			"internal_reference": req.Reference,
		},
	}

	if req.IdempotencyKey != "" {
		params.SetIdempotencyKey(req.IdempotencyKey)
	}

	pi, err := paymentintent.New(params)
	if err != nil {
		return nil, err
	}

	return &PaymentResponse{
		GatewayReference: pi.ID,
		ActionURL:        pi.ClientSecret,
		IsImmediate:      false,
	}, nil
}

func (s *StripeProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	secretKey := config.Get("STRIPE_API_SECRET", "")
	if secretKey == "" {
		return false, errors.New("stripe gateway misconfigured")
	}
	stripe.Key = secretKey

	pi, err := paymentintent.Get(gatewayRef, nil)
	if err != nil {
		return false, err
	}

	return pi.Status == stripe.PaymentIntentStatusSucceeded, nil
}

// payment/stripe.go

func (s *StripeProvider) RefundPayment(ctx context.Context, gatewayRef string, amount float64) (bool, error) {
	// 10/10 UPGRADE: Use Stripe's Refund API when you are ready
	// For now, this satisfies the Provider interface
	slog.Info("Stripe refund requested", "gatewayRef", gatewayRef, "amount", amount)

	// Example placeholder:
	// params := &stripe.RefundParams{PaymentIntent: stripe.String(gatewayRef)}
	// _, err := refund.New(params)

	return false, errors.New("stripe refund logic not yet implemented")
}
