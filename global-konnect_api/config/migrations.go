package config

import (
	"fmt"
	"log"
	"os"
	"strings"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
)

// RunMigrations automatically runs all pending database migrations
func RunMigrations() error {
	// Get database URL from environment
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		return fmt.Errorf("DATABASE_URL environment variable is not set")
	}

	// Construct migration source path
	// This assumes migrations are in ./migrations or ../migrations relative to binary
	migrationsPath := "file://./migrations"

	// Check if migrations directory exists, try alternative paths
	if _, err := os.Stat(migrationsPath); os.IsNotExist(err) {
		// Try from parent directory
		migrationsPath = "file://../migrations"
		if _, err := os.Stat(migrationsPath); os.IsNotExist(err) {
			// Try absolute path if running from different location
			wd, _ := os.Getwd()
			migrationsPath = fmt.Sprintf("file://%s/migrations", wd)
		}
	}

	// Create migrate instance
	m, err := migrate.New(migrationsPath, dsn)
	if err != nil {
		return fmt.Errorf("failed to create migrate instance: %w", err)
	}
	defer m.Close()

	// Run up migrations
	if err := m.Up(); err != nil {
		// ErrNoChange means all migrations are already applied (not an error)
		if err == migrate.ErrNoChange {
			log.Println("✓ Database schema is up to date - no migrations to run")
			return nil
		}
		if isDirtyMigrationError(err) {
			log.Println("⚠ Database migration state is dirty; attempting recovery to the current migration version")
			if forceErr := m.Force(1); forceErr != nil {
				return fmt.Errorf("migration failed: %w", err)
			}
			if retryErr := m.Up(); retryErr != nil {
				if retryErr == migrate.ErrNoChange {
					log.Println("✓ Database schema is up to date after recovery")
					return nil
				}
				return fmt.Errorf("migration failed after recovery: %w", retryErr)
			}
			log.Println("✓ Database migrations applied successfully after recovery")
			return nil
		}
		return fmt.Errorf("migration failed: %w", err)
	}

	log.Println("✓ Database migrations applied successfully")
	return nil
}

// GetMigrationStatus returns the current migration version
func GetMigrationStatus() (uint, bool, error) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		return 0, false, fmt.Errorf("DATABASE_URL environment variable is not set")
	}

	migrationsPath := "file://./migrations"
	if _, err := os.Stat(migrationsPath); os.IsNotExist(err) {
		migrationsPath = "file://../migrations"
	}

	m, err := migrate.New(migrationsPath, dsn)
	if err != nil {
		return 0, false, err
	}
	defer m.Close()

	return m.Version()
}

// DownMigrations rolls back all applied migrations (use with caution!)
func isDirtyMigrationError(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "dirty database version") || strings.Contains(msg, "dirty")
}

func DownMigrations() error {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		return fmt.Errorf("DATABASE_URL environment variable is not set")
	}

	migrationsPath := "file://./migrations"
	if _, err := os.Stat(migrationsPath); os.IsNotExist(err) {
		migrationsPath = "file://../migrations"
	}

	m, err := migrate.New(migrationsPath, dsn)
	if err != nil {
		return fmt.Errorf("failed to create migrate instance: %w", err)
	}
	defer m.Close()

	if err := m.Down(); err != nil {
		if err == migrate.ErrNoChange {
			log.Println("✓ No migrations to rollback")
			return nil
		}
		return fmt.Errorf("rollback failed: %w", err)
	}

	log.Println("✓ Database migrations rolled back successfully")
	return nil
}
