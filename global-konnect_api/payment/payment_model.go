package payment

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"
)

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

// PaymentRequest represents the internal data needed to start a transaction
type PaymentRequest struct {
	UserID         string          `json:"userId"`
	Gateway        string          `json:"gateway"`
	Email          string          `json:"email"`
	FullName       string          `json:"fullName,omitempty"` // Added for Stripe/Paystack fraud prevention
	Phone          string          `json:"phone,omitempty"`    // Crucial for M-Pesa STK Push
	Amount         float64         `json:"amount"`
	Currency       string          `json:"currency"`
	Purpose        PaymentPurpose  `json:"purpose"`
	Metadata       json.RawMessage `json:"metadata"`       // e.g., {"plan_id": "premium"} or {"credits": 50}
	Reference      string          `json:"reference"`      // Our internal DB transaction ID
	IdempotencyKey string          `json:"idempotencyKey"` // Prevents double-charging
	ReturnURL      string          `json:"returnUrl"`
}

// PaymentResponse is what is returned to the frontend/handler
type PaymentResponse struct {
	GatewayReference string `json:"gatewayReference"`
	CheckoutURL      string `json:"checkoutUrl,omitempty"`
	ActionURL        string `json:"actionUrl,omitempty"`
	IsImmediate      bool   `json:"isImmediate"` // True for STK Push (M-Pesa), False for Redirects (Stripe/Paystack)
	Message          string `json:"message,omitempty"`
}

// WebhookPayload provides a standard structure for receiving async gateway callbacks
type WebhookPayload struct {
	Gateway          PaymentGateway
	GatewayReference string
	RawBody          []byte
	Signature        string
}
type MpesaProvider struct {
	tokenMu     sync.RWMutex
	accessToken string
	tokenExpiry time.Time
	httpClient  *http.Client
}
type MpesaCallbackItem struct {
	Name  string      `json:"Name"`
	Value interface{} `json:"Value"`
}

type MpesaStkCallback struct {
	MerchantRequestID string `json:"MerchantRequestID"`
	CheckoutRequestID string `json:"CheckoutRequestID"`
	ResultCode        int    `json:"ResultCode"`
	ResultDesc        string `json:"ResultDesc"`
	CallbackMetadata  struct {
		Item []MpesaCallbackItem `json:"Item"`
	} `json:"CallbackMetadata"`
}

type MpesaCallbackPayload struct {
	Body struct {
		StkCallback MpesaStkCallback `json:"stkCallback"`
	} `json:"Body"`
}
