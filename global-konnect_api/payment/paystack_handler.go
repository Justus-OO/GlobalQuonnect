package payment

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"

	"global-konnect-api/config"
)

type PaystackProvider struct{}

func NewPaystackProvider() *PaystackProvider {
	return &PaystackProvider{}
}

func (p *PaystackProvider) InitializePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	secretKey := config.Get("PAYSTACK_SECRET_KEY", "")
	if secretKey == "" {
		return nil, errors.New("paystack gateway misconfigured")
	}

	url := "https://api.paystack.co/transaction/initialize"
	payload := map[string]interface{}{
		"email":        req.Email,
		"amount":       int(req.Amount * 100),
		"currency":     req.Currency,
		"reference":    req.Reference,
		"callback_url": req.ReturnURL,
	}

	body, _ := json.Marshal(payload)
	httpReq, _ := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(body))
	httpReq.Header.Set("Authorization", "Bearer "+secretKey)
	httpReq.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var result struct {
		Status bool `json:"status"`
		Data   struct {
			AuthorizationURL string `json:"authorization_url"`
			Reference        string `json:"reference"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil || !result.Status {
		return nil, fmt.Errorf("paystack initialization failed")
	}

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
	httpReq, _ := http.NewRequestWithContext(ctx, "GET", url, nil)
	httpReq.Header.Set("Authorization", "Bearer "+secretKey)

	client := &http.Client{}
	resp, err := client.Do(httpReq)
	if err != nil {
		return false, err
	}
	defer resp.Body.Close()

	var result struct {
		Data struct {
			Status string `json:"status"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return false, err
	}

	return result.Data.Status == "success", nil
}

// Add this method to your PaystackProvider struct
func (p *PaystackProvider) RefundPayment(ctx context.Context, gatewayRef string, amount float64) (bool, error) {
	// 10/10 UPGRADE: Stub this out so the code compiles.
	// Replace this with your actual Paystack Refund API call when ready.
	slog.Warn("Refund requested but not yet implemented for Paystack", "ref", gatewayRef)

	return false, errors.New("refund feature is currently under development")
}
