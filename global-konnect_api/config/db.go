package config

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

var DB *pgxpool.Pool

func ConnectDB() {
	// Production: Fetch DSN from Environment Variables
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL environment variable is not set")
	}

	config, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		log.Fatalf("Unable to parse database URL: %v", err)
	}

	// Production-grade pooling
	config.MaxConns = 20                   // Increase for higher production traffic
	config.MinConns = 5                    // Ensure warmth for quick responses
	config.MaxConnIdleTime = 30 * time.Minute

	// Exponential backoff for initial connection (Production Resilience)
	for i := 0; i < 5; i++ {
		DB, err = pgxpool.NewWithConfig(context.Background(), config)
		if err == nil {
			err = DB.Ping(context.Background())
		}

		if err == nil {
			fmt.Println("Successfully connected to the PostgreSQL pool!")
			return
		}

		log.Printf("DB unreachable, retrying in 5 seconds... (%d/5)", i+1)
		time.Sleep(5 * time.Second)
	}

	log.Fatalf("Could not connect to database after 5 attempts: %v", err)
}