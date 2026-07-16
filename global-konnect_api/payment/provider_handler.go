package payment

import "context"

// Provider forces Stripe, Paystack, and Mpesa to follow exact rules
type Provider interface {
	// InitializePayment initiates the flow (STK Push or Redirect URL)
	InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error)

	// VerifyPayment checks the "absolute truth" with the gateway
	VerifyPayment(ctx context.Context, gatewayRef string) (bool, error)

	// RefundPayment (Optional/Recommended) allows admins to reverse transactions
	RefundPayment(ctx context.Context, gatewayRef string, amount float64) (bool, error)
}
