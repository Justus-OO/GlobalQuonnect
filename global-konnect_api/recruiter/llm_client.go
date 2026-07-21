package recruiter

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"global-konnect-api/config"
)

// CallLLMProvider calls the Google Gemini API using the free-tier model with robust retry logic.
func CallLLMProvider(ctx context.Context, systemPrompt, userPrompt string) (string, error) {
	apiKey := os.Getenv("GEMINI_API_KEY")
	if apiKey == "" {
		return "", errors.New("GEMINI_API_KEY environment variable is not set")
	}

	rate := config.GetFloat("FX_RATE_USD_TO_KES", 130)
	currencyNote := fmt.Sprintf("Current USD->KES rate used for payment context: %.2f", rate)
	if strings.Contains(userPrompt, "{{exchange_rate}}") {
		userPrompt = strings.ReplaceAll(userPrompt, "{{exchange_rate}}", fmt.Sprintf("%.2f", rate))
	}
	if strings.Contains(systemPrompt, "{{exchange_rate}}") {
		systemPrompt = strings.ReplaceAll(systemPrompt, "{{exchange_rate}}", fmt.Sprintf("%.2f", rate))
	}

	payload := map[string]interface{}{
		"contents": []map[string]interface{}{
			{
				"parts": []map[string]string{
					{"text": userPrompt},
				},
			},
		},
		"systemInstruction": map[string]interface{}{
			"parts": []map[string]string{
				{"text": systemPrompt},
			},
		},
		"generationConfig": map[string]interface{}{
			"responseMimeType": "application/json",
			"temperature":      0.2, // Low temperature for consistent JSON structure
		},
	}

	payload["systemInstruction"].(map[string]interface{})["parts"].([]map[string]string)[0]["text"] = systemPrompt + "\n\nCurrency context: " + currencyNote
	jsonData, err := json.Marshal(payload)
	if err != nil {
		return "", fmt.Errorf("failed to marshal Gemini payload: %w", err)
	}

	url := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=%s", apiKey)
	maxRetries := 3
	baseDelay := 2 * time.Second
	var lastErr error

	for attempt := 0; attempt <= maxRetries; attempt++ {
		// 1. Exponential Backoff Wait (Happens on Retries)
		if attempt > 0 {
			fmt.Printf("[AI RETRY] Gemini API unavailable or timeout. Retrying in %v (Attempt %d/%d)...\n", baseDelay, attempt, maxRetries)
			select {
			case <-time.After(baseDelay):
				baseDelay *= 2 // Double the wait time for the next attempt (2s, 4s, 8s)
			case <-ctx.Done():
				return "", fmt.Errorf("parent context cancelled during AI retry wait: %w", ctx.Err())
			}
		}

		// 2. Setup per-attempt timeout
		reqCtx, cancel := context.WithTimeout(ctx, 30*time.Second)

		req, err := http.NewRequestWithContext(reqCtx, "POST", url, bytes.NewBuffer(jsonData))
		if err != nil {
			cancel()
			return "", fmt.Errorf("failed to create Gemini HTTP request: %w", err)
		}
		req.Header.Set("Content-Type", "application/json")

		// 3. Execute Request
		client := &http.Client{}
		resp, err := client.Do(req)

		// Handle Network/Timeout Errors
		if err != nil {
			cancel()
			lastErr = fmt.Errorf("Gemini API request execution failed: %w", err)
			continue // Jump to next iteration (which triggers the wait)
		}

		// 4. Read Response
		bodyBytes, readErr := io.ReadAll(resp.Body)
		resp.Body.Close() // Explicitly close inside the loop to prevent memory leaks
		cancel()          // Free the context immediately

		if readErr != nil {
			lastErr = fmt.Errorf("failed to read Gemini response body: %w", readErr)
			continue
		}

		// 5. Success Path
		if resp.StatusCode == http.StatusOK {
			var geminiResp struct {
				Candidates []struct {
					Content struct {
						Parts []struct {
							Text string `json:"text"`
						} `json:"parts"`
					} `json:"content"`
				} `json:"candidates"`
			}

			if unmarshalErr := json.Unmarshal(bodyBytes, &geminiResp); unmarshalErr != nil {
				return "", fmt.Errorf("failed to parse Gemini response payload: %w", unmarshalErr)
			}

			if len(geminiResp.Candidates) == 0 || len(geminiResp.Candidates[0].Content.Parts) == 0 {
				return "", errors.New("Gemini returned an empty completion content array")
			}

			return geminiResp.Candidates[0].Content.Parts[0].Text, nil
		}

		// 6. Error Path Validation
		lastErr = fmt.Errorf("Gemini API returned non-200 status: %d - %s", resp.StatusCode, string(bodyBytes))

		// Fail Fast: Do not retry 4xx errors (except 429 Too Many Requests)
		if resp.StatusCode >= 400 && resp.StatusCode < 500 && resp.StatusCode != http.StatusTooManyRequests {
			return "", lastErr
		}

		// If it's a 5xx or 429, the loop naturally continues to the next attempt
	}

	return "", fmt.Errorf("AI provider failed after %d attempts. Last error: %w", maxRetries+1, lastErr)
}
