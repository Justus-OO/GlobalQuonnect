package config

import (
	"context"
	"fmt"
	"strconv"
	"sync"
)

// SysConfig holds the cached database configurations
var (
	settingsCache map[string]string
	cacheMutex    sync.RWMutex
)

// InitSysConfig pulls all configurations from the database and loads them into memory.
// Call this ONCE in your main.go right after connecting to the database.
func InitSysConfig() error {
	ctx := context.Background()

	rows, err := DB.Query(ctx, "SELECT key, value FROM system_configs")
	if err != nil {
		return fmt.Errorf("failed to load system configs: %w", err)
	}
	defer rows.Close()

	newCache := make(map[string]string)
	for rows.Next() {
		var key, value string
		if err := rows.Scan(&key, &value); err != nil {
			return err
		}
		newCache[key] = value
	}

	// Safely swap the old cache with the new one
	cacheMutex.Lock()
	settingsCache = newCache
	cacheMutex.Unlock()

	fmt.Println("[SYSTEM] Database configurations loaded into memory.")
	return nil
}

// Get fetches a configuration value. It checks the memory cache first.
// If it doesn't exist, it returns a fallback/default value.
func Get(key string, fallback string) string {
	cacheMutex.RLock()
	defer cacheMutex.RUnlock()

	if val, exists := settingsCache[key]; exists {
		return val
	}
	return fallback
}

// GetInt fetches a configuration value as an integer, using the provided fallback when absent or invalid.
func GetInt(key string, fallback int) int {
	value := Get(key, "")
	if value == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return fallback
	}
	return parsed
}

// GetBool fetches a configuration value as a boolean, using the provided fallback when absent or invalid.
func GetBool(key string, fallback bool) bool {
	value := Get(key, "")
	if value == "" {
		return fallback
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return fallback
	}
	return parsed
}

// GetFloat fetches a configuration value as a float, using the provided fallback when absent or invalid.
func GetFloat(key string, fallback float64) float64 {
	value := Get(key, "")
	if value == "" {
		return fallback
	}
	parsed, err := strconv.ParseFloat(value, 64)
	if err != nil {
		return fallback
	}
	return parsed
}

// Update saves a new value to the database and instantly updates the local cache.
func Update(key string, newValue string) error {
	ctx := context.Background()

	// 1. Update the database (Upsert)
	query := `
		INSERT INTO system_configs (key, value, updated_at) 
		VALUES ($1, $2, NOW()) 
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
	`
	_, err := DB.Exec(ctx, query, key, newValue)
	if err != nil {
		return fmt.Errorf("failed to update config in DB: %w", err)
	}

	// 2. Update the in-memory cache
	cacheMutex.Lock()
	if settingsCache == nil {
		settingsCache = make(map[string]string)
	}
	settingsCache[key] = newValue
	cacheMutex.Unlock()

	return nil
}
