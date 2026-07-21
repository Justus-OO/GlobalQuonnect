package config

import "testing"

func TestGetFloatUsesFallbackWhenConfigMissing(t *testing.T) {
	settingsCache = map[string]string{}

	got := GetFloat("FX_RATE_USD_TO_KES", 130)
	if got != 130 {
		t.Fatalf("expected fallback 130, got %v", got)
	}
}

func TestGetFloatParsesConfiguredValue(t *testing.T) {
	settingsCache = map[string]string{"FX_RATE_USD_TO_KES": "127.5"}

	got := GetFloat("FX_RATE_USD_TO_KES", 130)
	if got != 127.5 {
		t.Fatalf("expected parsed value 127.5, got %v", got)
	}
}
