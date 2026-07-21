#!/bin/bash
# Migrations helper script for GlobalKonnect API

# Load environment variables from .env if it exists
if [ -f .env ]; then
    export $(cat .env | xargs)
fi

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "ERROR: DATABASE_URL environment variable not set"
    echo "Please set DATABASE_URL in your .env file or export it as an environment variable"
    exit 1
fi

# Parse command line arguments
ACTION="${1:-up}"
STEPS="${2:-0}"
VERSION="${3:-0}"

case "$ACTION" in
    up)
        if [ "$STEPS" -gt 0 ]; then
            go run tools/migrate.go -action=up -steps=$STEPS
        else
            go run tools/migrate.go -action=up
        fi
        ;;
    down)
        if [ "$STEPS" -gt 0 ]; then
            go run tools/migrate.go -action=down -steps=$STEPS
        else
            go run tools/migrate.go -action=down
        fi
        ;;
    version)
        go run tools/migrate.go -action=version
        ;;
    force)
        if [ "$VERSION" -eq 0 ]; then
            echo "ERROR: Version required for force action"
            echo "Usage: ./migrate.sh force <version>"
            exit 1
        fi
        go run tools/migrate.go -action=force -version=$VERSION
        ;;
    *)
        echo "Usage: ./migrate.sh <action> [options]"
        echo ""
        echo "Actions:"
        echo "  up [steps]      - Apply pending migrations (or N steps)"
        echo "  down [steps]    - Rollback migrations (or N steps)"
        echo "  version         - Show current migration version"
        echo "  force <version> - Force migration to specific version (CAUTION!)"
        echo ""
        echo "Examples:"
        echo "  ./migrate.sh up           # Apply all pending migrations"
        echo "  ./migrate.sh up 2         # Apply next 2 migrations"
        echo "  ./migrate.sh down         # Rollback all migrations"
        echo "  ./migrate.sh down 1       # Rollback 1 migration"
        echo "  ./migrate.sh version      # Show current version"
        echo "  ./migrate.sh force 1      # Force to version 1"
        exit 1
        ;;
esac
