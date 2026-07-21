package payment

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"math"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"global-konnect-api/config"
)

// Terminal Errors - Used by the worker to know when to mark a transaction as definitively FAILED
var (
	ErrMpesaCancelled         = errors.New("user cancelled the stk push prompt")
	ErrMpesaTimeout           = errors.New("stk push prompt timed out")
	ErrMpesaInsufficientFunds = errors.New("insufficient funds in m-pesa account")
	ErrMpesaPending           = errors.New("transaction is still being processed by safaricom")
)

type MpesaProvider struct {
	tokenMu     sync.RWMutex
	accessToken string
	tokenExpiry time.Time
	httpClient  *http.Client
}

func NewMpesaProvider() *MpesaProvider {
	return &MpesaProvider{
		httpClient: &http.Client{
			Timeout: 30 * time.Second, // Safaricom handshakes can be extremely slow
		},
	}
}

func (m *MpesaProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	shortCode := config.Get("MPESA_SHORTCODE", "")
	passkey := config.Get("MPESA_PASS_KEY", "")
	baseURL := config.Get("SERVER_BASE_URL", "")

	if shortCode == "" || passkey == "" || baseURL == "" {
		slog.Error("M-Pesa gateway configuration missing")
		return nil, errors.New("mpesa gateway misconfigured")
	}

	phone, err := normalizeMpesaPhone(req.Phone)
	if err != nil {
		slog.Warn("M-Pesa payment failed: invalid phone", "phone", req.Phone)
		return nil, err
	}

	targetAmount := req.Amount
	if strings.ToUpper(req.Currency) == "USD" {
		targetAmount = req.Amount * config.GetFloat("FX_RATE_USD_TO_KES", 130)
	}

	finalKesAmount := int(math.Round(targetAmount))
	if finalKesAmount <= 0 {
		return nil, errors.New("invalid transaction amount for M-Pesa")
	}

	token, err := m.getAccessToken(ctx)
	if err != nil {
		return nil, fmt.Errorf("mpesa auth error: %w", err)
	}

	url := "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
	if config.Get("MPESA_ENV", "SANDBOX") == "PRODUCTION" {
		url = "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
	}

	timestamp := time.Now().Format("20060102150405")
	password := base64.StdEncoding.EncodeToString([]byte(shortCode + passkey + timestamp))

	payload := map[string]interface{}{
		"BusinessShortCode": shortCode,
		"Password":          password,
		"Timestamp":         timestamp,
		"TransactionType":   "CustomerPayBillOnline",
		"Amount":            finalKesAmount,
		"PartyA":            phone,
		"PartyB":            shortCode,
		"PhoneNumber":       phone,
		"CallBackURL":       fmt.Sprintf("%s/api/webhooks/mpesa", baseURL),
		"AccountReference":  req.Reference,
		"TransactionDesc":   "GlobalKonnect Payment",
	}

	body, _ := json.Marshal(payload)
	httpReq, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Authorization", "Bearer "+token)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := m.httpClient.Do(httpReq)
	if err != nil {
		slog.Error("M-Pesa network failure", "error", err)
		return nil, fmt.Errorf("mpesa network error: %w", err)
	}
	defer resp.Body.Close()

	respBytes, _ := io.ReadAll(resp.Body)

	var result struct {
		CheckoutRequestID string `json:"CheckoutRequestID"`
		ResponseCode      string `json:"ResponseCode"`
		CustomerMessage   string `json:"CustomerMessage"`
		ErrorMessage      string `json:"errorMessage"`
	}
	_ = json.Unmarshal(respBytes, &result)

	if resp.StatusCode != http.StatusOK || result.ResponseCode != "0" {
		errMsg := result.CustomerMessage
		if errMsg == "" {
			errMsg = result.ErrorMessage
		}
		slog.Error("M-Pesa rejected initialization", "status", resp.StatusCode, "error", errMsg, "raw", string(respBytes))
		return nil, fmt.Errorf("mpesa rejected: %s", errMsg)
	}

	slog.Info("M-Pesa STK push initiated successfully", "checkoutID", result.CheckoutRequestID)

	return &PaymentResponse{
		GatewayReference: result.CheckoutRequestID,
		IsImmediate:      true,
		Message:          "Success. Please check your phone for the M-Pesa PIN prompt.",
	}, nil
}

func (m *MpesaProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	shortCode := config.Get("MPESA_SHORTCODE", "")
	passkey := config.Get("MPESA_PASS_KEY", "")

	token, err := m.getAccessToken(ctx)
	if err != nil {
		slog.Error("Failed to retrieve access token", "error", err)
		return false, err
	}

	url := "https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query"
	if config.Get("MPESA_ENV", "SANDBOX") == "PRODUCTION" {
		url = "https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query"
	}

	timestamp := time.Now().Format("20060102150405")
	password := base64.StdEncoding.EncodeToString([]byte(shortCode + passkey + timestamp))

	payload := map[string]interface{}{
		"BusinessShortCode": shortCode,
		"Password":          password,
		"Timestamp":         timestamp,
		"CheckoutRequestID": gatewayRef,
	}

	body, _ := json.Marshal(payload)
	httpReq, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	if err != nil {
		return false, err
	}
	httpReq.Header.Set("Authorization", "Bearer "+token)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := m.httpClient.Do(httpReq)
	if err != nil {
		slog.Error("M-Pesa network communication error", "ref", gatewayRef, "error", err)
		return false, err
	}
	defer resp.Body.Close()

	// Capture response body for debugging
	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return false, fmt.Errorf("failed to read response body: %w", err)
	}

	// Dynamic structure to handle Safaricom's inconsistent field naming
	var result struct {
		ResponseCode string `json:"ResponseCode"` // Often used for system errors
		ResultCode   string `json:"ResultCode"`   // Used for transaction status
		ResultDesc   string `json:"ResultDesc"`
		ErrorMessage string `json:"errorMessage"`
	}

	if err := json.Unmarshal(respBytes, &result); err != nil {
		slog.Error("Failed to decode Safaricom JSON", "raw", string(respBytes), "error", err)
		return false, fmt.Errorf("invalid response format from mpesa")
	}

	// 1. Handle explicit error messages (Usually means the request ID is invalid or not yet found)
	if result.ErrorMessage != "" {
		if strings.Contains(strings.ToLower(result.ErrorMessage), "processed") {
			return false, ErrMpesaPending
		}
		// If query registry doesn't know this CheckoutRequestID yet
		if strings.Contains(strings.ToLower(result.ErrorMessage), "not found") {
			return false, ErrMpesaPending
		}
		return false, fmt.Errorf("mpesa api error: %s", result.ErrorMessage)
	}

	// 2. Normalize Code (Safaricom sometimes puts status in ResponseCode instead of ResultCode)
	code := result.ResultCode
	if code == "" {
		code = result.ResponseCode
	}

	// 3. Handle Empty/Missing Codes (Transient Safaricom issues)
	if code == "" {
		slog.Warn("M-Pesa returned empty result/response codes. Treating as pending.", "ref", gatewayRef, "raw", string(respBytes))
		return false, ErrMpesaPending
	}

	// 4. Robust Switch Statement for Terminal States
	switch code {
	case "0":
		slog.Info("M-Pesa payment verified successfully", "ref", gatewayRef)
		return true, nil

	case "1032":
		slog.Info("M-Pesa payment cancelled by user", "ref", gatewayRef)
		return false, ErrMpesaCancelled

	case "1037":
		slog.Info("M-Pesa payment timed out", "ref", gatewayRef)
		return false, ErrMpesaTimeout

	case "1", "2001":
		slog.Info("M-Pesa transaction failed", "ref", gatewayRef, "code", code, "desc", result.ResultDesc)
		return false, ErrMpesaInsufficientFunds

	default:
		slog.Warn("M-Pesa verification returned unexpected code",
			"code", code,
			"desc", result.ResultDesc,
			"ref", gatewayRef)
		return false, fmt.Errorf("unknown mpesa result: %s - %s", code, result.ResultDesc)
	}
}

// RefundPayment utilizes the official Safaricom Reversal API
func (m *MpesaProvider) RefundPayment(ctx context.Context, gatewayRef string, amount float64) (bool, error) {
	token, err := m.getAccessToken(ctx)
	if err != nil {
		return false, err
	}

	initiatorName := config.Get("MPESA_INITIATOR_NAME", "")
	initiatorPassword := config.Get("MPESA_INITIATOR_PASSWORD", "") // Must be encrypted via Safaricom Public Key
	shortCode := config.Get("MPESA_SHORTCODE", "")

	if initiatorName == "" || initiatorPassword == "" {
		slog.Warn("M-Pesa reversal credentials missing. Manual refund required.")
		return false, errors.New("reversal credentials misconfigured")
	}

	url := "https://sandbox.safaricom.co.ke/mpesa/reversal/v1/request"
	if config.Get("MPESA_ENV", "SANDBOX") == "PRODUCTION" {
		url = "https://api.safaricom.co.ke/mpesa/reversal/v1/request"
	}

	payload := map[string]interface{}{
		"Initiator":              initiatorName,
		"SecurityCredential":     initiatorPassword,
		"CommandID":              "TransactionReversal",
		"TransactionID":          gatewayRef,
		"Amount":                 math.Round(amount),
		"ReceiverParty":          shortCode,
		"RecieverIdentifierType": "11",
		"ResultURL":              fmt.Sprintf("%s/api/webhooks/mpesa/reversal/result", config.Get("SERVER_BASE_URL", "")),
		"QueueTimeOutURL":        fmt.Sprintf("%s/api/webhooks/mpesa/reversal/timeout", config.Get("SERVER_BASE_URL", "")),
		"Remarks":                "Refund via GlobalKonnect",
		"Occasion":               "Customer Refund",
	}

	body, _ := json.Marshal(payload)
	httpReq, _ := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	httpReq.Header.Set("Authorization", "Bearer "+token)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := m.httpClient.Do(httpReq)
	if err != nil || resp.StatusCode != http.StatusOK {
		return false, errors.New("failed to submit m-pesa reversal request")
	}

	return true, nil
}

func (m *MpesaProvider) getAccessToken(ctx context.Context) (string, error) {
	m.tokenMu.RLock()
	if m.accessToken != "" && time.Now().Before(m.tokenExpiry.Add(-5*time.Minute)) {
		token := m.accessToken
		m.tokenMu.RUnlock()
		return token, nil
	}
	m.tokenMu.RUnlock()

	m.tokenMu.Lock()
	defer m.tokenMu.Unlock()

	if m.accessToken != "" && time.Now().Before(m.tokenExpiry.Add(-5*time.Minute)) {
		return m.accessToken, nil
	}

	consumerKey := config.Get("MPESA_CONSUMER_KEY", "")
	consumerSecret := config.Get("MPESA_CONSUMER_SECRET", "")

	url := "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
	if config.Get("MPESA_ENV", "SANDBOX") == "PRODUCTION" {
		url = "https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
	}

	req, _ := http.NewRequestWithContext(ctx, "GET", url, nil)
	req.SetBasicAuth(consumerKey, consumerSecret)

	resp, err := m.httpClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("failed to retrieve token, status: %d", resp.StatusCode)
	}

	var result struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   string `json:"expires_in"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", err
	}

	m.accessToken = result.AccessToken
	m.tokenExpiry = time.Now().Add(1 * time.Hour)

	return m.accessToken, nil
}

func normalizeMpesaPhone(phone string) (string, error) {
	re := regexp.MustCompile(`[^0-9]`)
	clean := re.ReplaceAllString(phone, "")

	if len(clean) == 9 && (strings.HasPrefix(clean, "7") || strings.HasPrefix(clean, "1")) {
		return "254" + clean, nil
	}
	if len(clean) == 10 && strings.HasPrefix(clean, "0") {
		return "254" + clean[1:], nil
	}
	if len(clean) == 12 && strings.HasPrefix(clean, "254") {
		return clean, nil
	}

	slog.Warn("Invalid phone format attempted", "phone", phone)
	return "", errors.New("invalid kenyan phone number")
}
