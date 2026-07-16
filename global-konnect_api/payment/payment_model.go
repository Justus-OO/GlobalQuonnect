package payment

import "encoding/json"

type PaymentPurpose string

const (
	PurposeSubscription        PaymentPurpose = "SUBSCRIPTION"
	PurposeCredits             PaymentPurpose = "CREDITS"
	PurposeActivation          PaymentPurpose = "ACTIVATION_FEE"
	PurposeCompanySubscription PaymentPurpose = "COMPANY_SUBSCRIPTION"
)

type PaymentGateway string

const (
	GatewayStripe   PaymentGateway = "STRIPE"
	GatewayPaystack PaymentGateway = "PAYSTACK"
	GatewayMpesa    PaymentGateway = "MPESA"
)

type PaymentRequest struct {
	UserID         string          `json:"userId"`
	Gateway        string          `json:"gateway"`
	Email          string          `json:"email"`
	FullName       string          `json:"fullName,omitempty"`
	Phone          string          `json:"phone,omitempty"`
	Amount         float64         `json:"amount"`
	Currency       string          `json:"currency"`
	Purpose        PaymentPurpose  `json:"purpose"`
	Metadata       json.RawMessage `json:"metadata"`
	Reference      string          `json:"reference"`
	IdempotencyKey string          `json:"idempotencyKey"`
	ReturnURL      string          `json:"returnUrl"`
}

type PaymentResponse struct {
	GatewayReference string `json:"gatewayReference"`
	CheckoutURL      string `json:"checkoutUrl,omitempty"`
	ActionURL        string `json:"actionUrl,omitempty"`
	IsImmediate      bool   `json:"isImmediate"`
	Message          string `json:"message,omitempty"`
}

type SupportedMethods struct {
	CountryCode string           `json:"countryCode"`
	Gateways    []PaymentGateway `json:"gateways"`
	Default     PaymentGateway   `json:"default"`
}
