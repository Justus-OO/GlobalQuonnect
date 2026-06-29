package payment

import "context"

// Provider forces Stripe, Paystack, and Mpesa to follow exact rules
type Provider interface {
	InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error)
	VerifyPayment(ctx context.Context, gatewayRef string) (bool, error)
}
