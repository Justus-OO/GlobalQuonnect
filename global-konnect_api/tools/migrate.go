// +build ignore

package main

import (
	"flag"
	"fmt"
	"log"
	"os"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
)

func main() {
	action := flag.String("action", "up", "Migration action: up, down, version, or force")
	steps := flag.Int("steps", 0, "Number of steps to migrate (for up/down)")
	version := flag.Int("version", 0, "Target version (for force)")
	flag.Parse()

	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL environment variable not set")
	}

	m, err := migrate.New("file://./migrations", dsn)
	if err != nil {
		log.Fatalf("Failed to create migrate instance: %v", err)
	}
	defer m.Close()

	switch *action {
	case "up":
		if *steps > 0 {
			if err := m.Steps(*steps); err != nil && err != migrate.ErrNoChange {
				log.Fatalf("Migration failed: %v", err)
			}
		} else {
			if err := m.Up(); err != nil && err != migrate.ErrNoChange {
				log.Fatalf("Migration failed: %v", err)
			}
		}
		fmt.Println("✓ Migrations applied successfully")

	case "down":
		if *steps > 0 {
			if err := m.Steps(-*steps); err != nil && err != migrate.ErrNoChange {
				log.Fatalf("Rollback failed: %v", err)
			}
		} else {
			if err := m.Down(); err != nil && err != migrate.ErrNoChange {
				log.Fatalf("Rollback failed: %v", err)
			}
		}
		fmt.Println("✓ Migrations rolled back successfully")

	case "version":
		v, dirty, err := m.Version()
		if err != nil {
			log.Fatalf("Failed to get version: %v", err)
		}
		status := "clean"
		if dirty {
			status = "dirty"
		}
		fmt.Printf("Version: %d (%s)\n", v, status)

	case "force":
		if *version == 0 {
			log.Fatal("--version required for force action")
		}
		if err := m.Force(*version); err != nil {
			log.Fatalf("Force failed: %v", err)
		}
		fmt.Printf("✓ Migration version forced to %d\n", *version)

	default:
		log.Fatalf("Unknown action: %s (use up, down, version, or force)", *action)
	}
}
