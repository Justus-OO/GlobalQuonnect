package payment

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"global-konnect-api/config"

	"github.com/gin-gonic/gin"
)

var (
	globalMpesaProvider *MpesaProvider
	providerOnce        sync.Once
)

// GetMpesaProvider ensures only ONE instance of the provider exists in memory.
// This guarantees the token cache and connection pools are shared globally.
func GetMpesaProvider() *MpesaProvider {
	providerOnce.Do(func() {
		globalMpesaProvider = &MpesaProvider{
			httpClient: &http.Client{
				Timeout: 15 * time.Second,
				Transport: &http.Transport{
					MaxIdleConns:        100,
					MaxIdleConnsPerHost: 100,
					IdleConnTimeout:     90 * time.Second,
					DisableKeepAlives:   false, // Keep connections open for speed
				},
			},
		}
	})
	return globalMpesaProvider
}

// ==========================================
// 3. CORE SERVICE LOGIC
// ==========================================

func (m *MpesaProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	shortCode := config.Get("MPESA_SHORTCODE", "")
	passkey := config.Get("MPESA_PASS_KEY", "")
	baseURL := config.Get("SERVER_BASE_URL", "")

	// 1. Debugging: Log your Configs
	fmt.Printf("[MPESA DEBUG] Configs -> ShortCode: %s, BaseURL: %s\n", shortCode, baseURL)

	if shortCode == "" || passkey == "" || baseURL == "" {
		return nil, errors.New("mpesa gateway is offline: missing configurations")
	}

	phone, err := normalizeMpesaPhone(req.Phone)
	if err != nil {
		return nil, err
	}

	token, err := m.getAccessToken(ctx)
	if err != nil {
		return nil, fmt.Errorf("auth failure: %w", err)
	}

	url := "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
	if isMpesaProduction() {
		url = "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
	}

	timestamp := time.Now().Format("20060102150405")
	password := base64.StdEncoding.EncodeToString([]byte(shortCode + passkey + timestamp))

	// Ensure the callback URL ends with the path, not just the base
	callbackURL := fmt.Sprintf("%s/api/webhooks/mpesa/callback", baseURL)

	payload := map[string]interface{}{
		"BusinessShortCode": shortCode,
		"Password":          password,
		"Timestamp":         timestamp,
		"TransactionType":   "CustomerPayBillOnline",
		"Amount":            int(req.Amount),
		"PartyA":            phone,
		"PartyB":            shortCode,
		"PhoneNumber":       phone,
		"CallBackURL":       callbackURL,
		"AccountReference":  req.Reference,
		"TransactionDesc":   "GlobalKonnect Subscription",
	}

	body, _ := json.Marshal(payload)

	// 2. Debugging: Log the Request
	fmt.Printf("[MPESA DEBUG] URL: %s\n", url)
	fmt.Printf("[MPESA DEBUG] Request Body: %s\n", string(body))

	httpReq, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	if err != nil {
		return nil, fmt.Errorf("failed to build STK request: %w", err)
	}

	httpReq.Header.Set("Authorization", "Bearer "+token)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := m.httpClient.Do(httpReq)
	if err != nil {
		return nil, fmt.Errorf("mpesa network timeout: %w", err)
	}
	defer resp.Body.Close()

	// 3. Read the Body into a buffer so we can log the raw response
	respBody, _ := io.ReadAll(resp.Body) // Ensure "io" is imported as "io"
	fmt.Printf("[MPESA DEBUG] Raw Response: %s\n", string(respBody))

	var result struct {
		CheckoutRequestID string `json:"CheckoutRequestID"`
		ResponseCode      string `json:"ResponseCode"`
		CustomerMessage   string `json:"CustomerMessage"`
		ErrorMessage      string `json:"errorMessage"`
	}

	if err := json.Unmarshal(respBody, &result); err != nil {
		return nil, errors.New("invalid response from payment gateway")
	}

	if resp.StatusCode != http.StatusOK || result.ResponseCode != "0" {
		errMsg := result.CustomerMessage
		if errMsg == "" {
			errMsg = result.ErrorMessage
		}
		return nil, fmt.Errorf("gateway rejected: %s", errMsg)
	}

	return &PaymentResponse{
		GatewayReference: result.CheckoutRequestID,
		IsImmediate:      true,
		Message:          "Success. Please check your phone to enter your M-Pesa PIN.",
	}, nil
}
func (m *MpesaProvider) VerifyPayment(ctx context.Context, gatewayRef string) (bool, error) {
	shortCode := config.Get("MPESA_SHORTCODE", "")
	passkey := config.Get("MPESA_PASS_KEY", "")

	token, err := m.getAccessToken(ctx)
	if err != nil {
		return false, err
	}

	url := "https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query"
	if isMpesaProduction() {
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
	httpReq, _ := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	httpReq.Header.Set("Authorization", "Bearer "+token)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := m.httpClient.Do(httpReq)
	if err != nil {
		return false, err
	}
	defer resp.Body.Close()

	var result struct {
		ResultCode string `json:"ResultCode"`
		ResultDesc string `json:"ResultDesc"`
	}
	json.NewDecoder(resp.Body).Decode(&result)

	if result.ResultCode == "0" {
		return true, nil
	}
	return false, fmt.Errorf("payment incomplete: %s", result.ResultDesc)
}

func (m *MpesaProvider) getAccessToken(ctx context.Context) (string, error) {
	m.tokenMu.RLock()
	if m.accessToken != "" && time.Now().Before(m.tokenExpiry) {
		token := m.accessToken
		m.tokenMu.RUnlock()
		return token, nil
	}
	m.tokenMu.RUnlock()

	m.tokenMu.Lock()
	defer m.tokenMu.Unlock()

	// Double-check pattern
	if m.accessToken != "" && time.Now().Before(m.tokenExpiry) {
		return m.accessToken, nil
	}

	consumerKey := config.Get("MPESA_CONSUMER_KEY", "")
	consumerSecret := config.Get("MPESA_CONSUMER_SECRET", "")

	url := "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
	if isMpesaProduction() {
		url = "https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
	}

	req, _ := http.NewRequestWithContext(ctx, "GET", url, nil)
	req.SetBasicAuth(consumerKey, consumerSecret)

	resp, err := m.httpClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("token fetch failed: %w", err)
	}
	defer resp.Body.Close()

	var result struct {
		AccessToken string `json:"access_token"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", errors.New("invalid auth payload")
	}

	m.accessToken = result.AccessToken
	m.tokenExpiry = time.Now().Add(55 * time.Minute)

	return m.accessToken, nil
}

// ==========================================
// 4. HTTP HANDLERS (Used in main.go)
// ==========================================

func InitializeMpesaPayment(c *gin.Context) {
	var req PaymentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload. Ensure phone, amount, reference, and purpose are provided."})
		return
	}

	// Use Singleton
	provider := GetMpesaProvider()

	resp, err := provider.InitializePayment(c.Request.Context(), req)
	if err != nil {
		fmt.Printf("[MPESA INIT ERROR] %v\n", err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "Failed to initialize payment. Please try again."})
		return
	}

	c.JSON(http.StatusOK, resp)
}

func VerifyMpesaPayment(c *gin.Context) {
	gatewayRef := c.Param("reference")
	if gatewayRef == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing checkout reference"})
		return
	}

	// Use Singleton
	provider := GetMpesaProvider()

	isSuccess, err := provider.VerifyPayment(c.Request.Context(), gatewayRef)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status": "failed",
			"error":  err.Error(),
		})
		return
	}

	if isSuccess {
		c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Payment verified"})
	}
}

func HandleMpesaCallback(c *gin.Context) {
	// 1. Use the named struct we defined above
	var callbackData MpesaCallbackPayload

	if err := c.ShouldBindJSON(&callbackData); err != nil {
		fmt.Printf("[MPESA WEBHOOK WARN] Failed to parse payload: %v\n", err)
		c.JSON(http.StatusOK, gin.H{"ResultCode": 1, "ResultDesc": "Rejected payload"})
		return
	}

	stk := callbackData.Body.StkCallback

	// 2. DECOUPLED DATABASE UPDATE:
	// Notice how clean the parameter list is now: metadata []MpesaCallbackItem
	go func(resultCode int, reqID string, metadata []MpesaCallbackItem, desc string) {
		bgCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()

		if resultCode == 0 {
			var receiptNumber string
			var amount float64

			for _, item := range metadata {
				if item.Name == "MpesaReceiptNumber" {
					receiptNumber = fmt.Sprintf("%v", item.Value)
				} else if item.Name == "Amount" {
					if v, ok := item.Value.(float64); ok {
						amount = v
					}
				}
			}

			fmt.Printf("[MPESA WEBHOOK] SUCCESS - Receipt: %s, Ref: %s, Amount: %.2f\n", receiptNumber, reqID, amount)

			// UPDATE DATABASE
			_, err := config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'Completed', gateway_receipt = $1, updated_at = NOW() WHERE gateway_reference = $2", receiptNumber, reqID)
			if err != nil {
				fmt.Printf("[DB CRITICAL] Failed to mark payment as completed for %s: %v\n", reqID, err)
			}

		} else {
			fmt.Printf("[MPESA WEBHOOK] FAILED - Ref: %s, Reason: %s\n", reqID, desc)

			// UPDATE DATABASE
			_, err := config.DB.Exec(bgCtx, "UPDATE billing_transactions SET status = 'Failed', updated_at = NOW() WHERE gateway_reference = $1", reqID)
			if err != nil {
				fmt.Printf("[DB ERROR] Failed to mark payment as failed for %s: %v\n", reqID, err)
			}
		}
	}(stk.ResultCode, stk.CheckoutRequestID, stk.CallbackMetadata.Item, stk.ResultDesc)

	// ALWAYS RESPOND TO SAFARICOM FAST
	c.JSON(http.StatusOK, gin.H{
		"ResultCode": 0,
		"ResultDesc": "Accepted",
	})
}

func isMpesaProduction() bool {
	return config.Get("MPESA_ENV", "SANDBOX") == "PRODUCTION"
}

func normalizeMpesaPhone(phone string) (string, error) {
	phone = strings.ReplaceAll(phone, " ", "")
	phone = strings.ReplaceAll(phone, "-", "")
	phone = strings.ReplaceAll(phone, "+", "")

	if strings.HasPrefix(phone, "07") || strings.HasPrefix(phone, "01") {
		return "254" + phone[1:], nil
	}
	if strings.HasPrefix(phone, "7") || strings.HasPrefix(phone, "1") {
		return "254" + phone, nil
	}
	if strings.HasPrefix(phone, "2547") || strings.HasPrefix(phone, "2541") {
		return phone, nil
	}

	return "", errors.New("invalid kenyan phone number format")
}
