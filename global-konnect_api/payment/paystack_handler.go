package payment

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"math"
	"net/http"
	"strings"
	"time"

	"global-konnect-api/config"
)

// Terminal Errors - Used by the background worker to know when to mark a transaction as definitively FAILED
var (
	ErrPaystackAbandoned = errors.New("user abandoned the payment prompt")
	ErrPaystackFailed    = errors.New("payment failed or was declined")
	ErrPaystackPending   = errors.New("transaction is still pending")
)

type PaystackProvider struct {
	httpClient *http.Client
}

func NewPaystackProvider() *PaystackProvider {
	return &PaystackProvider{
		httpClient: &http.Client{
			// 30s timeout aligns with the frontend's 45s abort window,
			// ensuring the backend safely drops before the frontend does.
			Timeout: 30 * time.Second,
		},
	}
}

// Helper to extract the exact error message from Paystack's API safely
func parsePaystackError(body io.Reader) string {
	raw, _ := io.ReadAll(body)
	var errResp struct {
		Message string `json:"message"`
	}
	if err := json.Unmarshal(raw, &errResp); err == nil && errResp.Message != "" {
		return errResp.Message
	}
	// Fallback to returning a snippet of the raw body if parsing fails
	if len(raw) > 0 {
		if len(raw) > 150 {
			return string(raw[:150]) + "..."
		}
		return string(raw)
	}
	return "unknown paystack network error"
}

func (p *PaystackProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	if secretKey == "" {
		slog.Error("Paystack gateway misconfigured: missing secret key")
		return nil, errors.New("paystack gateway misconfigured")
	}

	// 💱 ON-THE-FLY CONVERSION
	targetCurrency := strings.ToUpper(req.Currency)
	targetAmount := req.Amount

	if targetCurrency == "USD" {
		conversionRate := config.GetFloat("FX_RATE_USD_TO_KES", 130)
		targetCurrency = "KES"
		targetAmount = req.Amount * conversionRate
		slog.Info("Converted USD to KES for Paystack",
			"usdAmount", req.Amount,
			"kesAmount", targetAmount,
			"rate", conversionRate,
		)
	}

	// Paystack absolutely requires an email. Fallback to a safe internal placeholder if missing.
	email := req.Email
	if email == "" {
		email = "billing@globalkonnect.com"
	}

	url := "https://api.paystack.co/transaction/initialize"
	payload := map[string]interface{}{
		"email":        email,
		"amount":       int(targetAmount * 100), // Convert the KES amount to Kobo/Cents
		"currency":     targetCurrency,
		"reference":    req.Reference, // Crucial for Idempotency and Webhook mapping
		"callback_url": req.ReturnURL,
	}

	body, _ := json.Marshal(payload)
	httpReq, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Authorization", "Bearer "+secretKey)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := p.httpClient.Do(httpReq)
	if err != nil {
		slog.Error("Paystack network request failed", "error", err)
		return nil, fmt.Errorf("paystack network error: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		errMsg := parsePaystackError(resp.Body)
		slog.Error("Paystack rejected initialization", "statusCode", resp.StatusCode, "reason", errMsg)
		return nil, fmt.Errorf("paystack rejected: %s", errMsg)
	}

	var result struct {
		Status bool `json:"status"`
		Data   struct {
			AuthorizationURL string `json:"authorization_url"`
			Reference        string `json:"reference"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil || !result.Status {
		return nil, errors.New("failed to decode paystack response payload")
	}

	slog.Info("Paystack checkout initialized successfully", "reference", result.Data.Reference)

	return &PaymentResponse{
		GatewayReference: result.Data.Reference,
		CheckoutURL:      result.Data.AuthorizationURL,
		IsImmediate:      false,
	}, nil
}

func (p *PaystackProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	if secretKey == "" {
		return false, errors.New("paystack gateway misconfigured")
	}

	url := fmt.Sprintf("https://api.paystack.co/transaction/verify/%s", gatewayRef)
	httpReq, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return false, err
	}
	httpReq.Header.Set("Authorization", "Bearer "+secretKey)

	resp, err := p.httpClient.Do(httpReq)
	if err != nil {
		slog.Error("Paystack verification network error", "reference", gatewayRef, "error", err)
		return false, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		errMsg := parsePaystackError(resp.Body)
		slog.Error("Paystack verification API failed", "reference", gatewayRef, "reason", errMsg)
		return false, fmt.Errorf("verification request failed: %s", errMsg)
	}

	var result struct {
		Data struct {
			Status  string `json:"status"`
			Message string `json:"gateway_response"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		slog.Error("Failed to decode Paystack verification response", "error", err)
		return false, err
	}

	// 🚀 Strict Status Mapping for the Reconciliation Worker
	status := strings.ToLower(result.Data.Status)

	switch status {
	case "success":
		slog.Info("Paystack payment verified successfully", "reference", gatewayRef)
		return true, nil
	case "abandoned":
		slog.Info("Paystack payment abandoned by user", "reference", gatewayRef)
		return false, ErrPaystackAbandoned
	case "failed", "reversed":
		slog.Warn("Paystack payment failed or reversed", "reference", gatewayRef, "gateway_msg", result.Data.Message)
		return false, ErrPaystackFailed
	case "ongoing", "pending", "processing", "queued":
		return false, ErrPaystackPending
	default:
		slog.Warn("Paystack verification returned unknown status", "reference", gatewayRef, "status", status)
		return false, fmt.Errorf("unknown paystack status: %s", status)
	}
}

func (p *PaystackProvider) RefundPayment(ctx context.Context, gatewayRef string, amount float64) (bool, error) {
	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	if secretKey == "" {
		return false, errors.New("paystack gateway misconfigured")
	}

	slog.Info("Initiating Paystack refund", "reference", gatewayRef, "amount", amount)

	url := "https://api.paystack.co/refund"
	payload := map[string]interface{}{
		"transaction": gatewayRef,
	}

	// Support partial refunds. If > 0, refund that exact Kobo amount. Otherwise, full refund.
	if amount > 0 {
		payload["amount"] = int(math.Round(amount * 100))
	}

	body, _ := json.Marshal(payload)
	httpReq, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	if err != nil {
		return false, err
	}
	httpReq.Header.Set("Authorization", "Bearer "+secretKey)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := p.httpClient.Do(httpReq)
	if err != nil {
		slog.Error("Paystack refund network request failed", "error", err)
		return false, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		errMsg := parsePaystackError(resp.Body)
		slog.Error("Paystack rejected refund", "reference", gatewayRef, "reason", errMsg)
		return false, fmt.Errorf("paystack refund error: %s", errMsg)
	}

	var result struct {
		Status bool `json:"status"`
		Data   struct {
			Status string `json:"status"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return false, err
	}

	isRefunded := result.Data.Status == "processed" || result.Data.Status == "pending"

	slog.Info("Paystack refund requested successfully", "reference", gatewayRef, "status", result.Data.Status)

	return isRefunded, nil
}
