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
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"global-konnect-api/config"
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
			Timeout: 20 * time.Second, // Increased to account for STK processing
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

	token, err := m.getAccessToken(ctx)
	if err != nil {
		slog.Error("M-Pesa auth failure", "error", err)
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
		"Amount":            int(req.Amount),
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

	var resp *http.Response
	for i := 0; i < 2; i++ {
		resp, err = m.httpClient.Do(httpReq)
		if err == nil {
			break
		}
		time.Sleep(500 * time.Millisecond)
	}
	if err != nil {
		slog.Error("M-Pesa network failure", "error", err)
		return nil, fmt.Errorf("mpesa network error: %w", err)
	}
	defer resp.Body.Close()

	// Read body into a buffer for logging and decoding
	respBytes, _ := io.ReadAll(resp.Body)

	var result struct {
		CheckoutRequestID string `json:"CheckoutRequestID"`
		ResponseCode      string `json:"ResponseCode"`
		CustomerMessage   string `json:"CustomerMessage"`
		ErrorMessage      string `json:"errorMessage"`
	}
	json.Unmarshal(respBytes, &result)

	if resp.StatusCode != http.StatusOK || result.ResponseCode != "0" {
		errMsg := result.CustomerMessage
		if errMsg == "" {
			errMsg = result.ErrorMessage
		}
		slog.Error("M-Pesa rejected initialization",
			"status", resp.StatusCode,
			"code", result.ResponseCode,
			"error", errMsg,
			"raw", string(respBytes))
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
		slog.Error("Failed to get token for verification", "error", err)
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
		slog.Error("M-Pesa verification network error", "error", err)
		return false, err
	}
	defer resp.Body.Close()

	var result struct {
		ResultCode string `json:"ResultCode"`
		ResultDesc string `json:"ResultDesc"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		slog.Error("Failed to decode verification response", "error", err)
		return false, err
	}

	// 10/10 UPGRADE: Explicit logging of failure reasons
	if result.ResultCode != "0" {
		slog.Info("M-Pesa payment verification returned non-success",
			"code", result.ResultCode,
			"desc", result.ResultDesc,
			"ref", gatewayRef)
		return false, fmt.Errorf("payment verification failed: %s", result.ResultDesc)
	}

	slog.Info("M-Pesa payment verified successfully", "ref", gatewayRef)
	return true, nil
}

func (m *MpesaProvider) getAccessToken(ctx context.Context) (string, error) {
	m.tokenMu.RLock()
	// Token expires in 1 hour; we refresh with 5 mins to spare
	if m.accessToken != "" && time.Now().Before(m.tokenExpiry.Add(-5*time.Minute)) {
		token := m.accessToken
		m.tokenMu.RUnlock()
		return token, nil
	}
	m.tokenMu.RUnlock()

	m.tokenMu.Lock()
	defer m.tokenMu.Unlock()

	// Double-check after acquiring lock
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

	var result struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   string `json:"expires_in"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", err
	}

	m.accessToken = result.AccessToken
	// Safaricom usually returns 3600 seconds
	m.tokenExpiry = time.Now().Add(1 * time.Hour)

	return m.accessToken, nil
}

func normalizeMpesaPhone(phone string) (string, error) {
	// 10/10 UPGRADE: Regex based normalization is cleaner and less error-prone
	re := regexp.MustCompile(`[^0-9]`)
	clean := re.ReplaceAllString(phone, "")

	if len(clean) == 9 && strings.HasPrefix(clean, "7") {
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
