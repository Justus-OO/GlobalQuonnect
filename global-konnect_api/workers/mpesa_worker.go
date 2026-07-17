package workers

import (
	"context"
	"errors"
	"log/slog"
	"math/rand"
	"time"

	"global-konnect-api/config"
	"global-konnect-api/payment"
)

// StartPaymentReconciliationWorker runs a background loop to resolve orphaned M-Pesa STK Pushes
func StartPaymentReconciliationWorker(paymentSvc *payment.Service) {
	ticker := time.NewTicker(2 * time.Minute)
	go func() {
		for range ticker.C {
			processPendingTransactions(paymentSvc)
		}
	}()
}

func processPendingTransactions(paymentSvc *payment.Service) {
	// Create a context with a timeout for the entire batch operation
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()

	// 1. Fetch transactions stuck in PENDING for more than 2 minutes, but less than 3 hours old
	query := `
       SELECT id, gateway_reference 
       FROM billing_transactions 
       WHERE status = 'PENDING' 
         AND gateway = 'MPESA' 
         AND gateway_reference IS NOT NULL
         AND created_at < NOW() - INTERVAL '2 minutes'
         AND created_at > NOW() - INTERVAL '3 hours'
       LIMIT 10
    `

	rows, err := config.DB.Query(ctx, query)
	if err != nil {
		slog.Error("[WORKER] Failed to query pending transactions", "error", err)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var txID, gatewayRef string
		if err := rows.Scan(&txID, &gatewayRef); err != nil {
			continue
		}

		slog.Info("[WORKER] Reconciling orphaned transaction", "txID", txID, "ref", gatewayRef)

		// 2. Attempt to fulfill via Safaricom Query
		err := paymentSvc.VerifyAndFulfill(ctx, payment.GatewayMpesa, gatewayRef)

		// 3. Evaluate Safaricom's response
		if err != nil {
			// Handle Terminal Failures
			if errors.Is(err, payment.ErrMpesaCancelled) ||
				errors.Is(err, payment.ErrMpesaTimeout) ||
				errors.Is(err, payment.ErrMpesaInsufficientFunds) {

				slog.Warn("[WORKER] Transaction terminal failure. Updating to FAILED.", "txID", txID, "reason", err.Error())
				_, dbErr := config.DB.Exec(ctx, "UPDATE billing_transactions SET status = 'FAILED', updated_at = NOW() WHERE id = $1", txID)
				if dbErr != nil {
					slog.Error("[WORKER] Failed to update ledger status", "txID", txID, "error", dbErr)
				}
			} else if errors.Is(err, payment.ErrMpesaPending) {
				slog.Info("[WORKER] Transaction still processing by Safaricom, skipping.", "txID", txID)
				continue
			} else {
				// Log network errors, but leave PENDING so they can be retried next cycle
				slog.Error("[WORKER] Transient network error during reconciliation", "txID", txID, "error", err)
			}
		}

		// 🚀 10/10 UPGRADE: Add randomized "Jitter" delay between requests.
		// This prevents "Spike Arrest" errors by spreading requests over time.
		sleepDuration := time.Duration(3+rand.Intn(3)) * time.Second
		time.Sleep(sleepDuration)
	}
}
