@echo off
REM Migrations helper script for GlobalKonnect API (Windows)

setlocal enabledelayedexpansion

REM Load .env file if it exists
if exist .env (
    for /f "usebackq delims==" %%a in (.env) do (
        set %%a
    )
)

REM Check if DATABASE_URL is set
if "!DATABASE_URL!"=="" (
    echo ERROR: DATABASE_URL environment variable not set
    echo Please set DATABASE_URL in your .env file or as an environment variable
    exit /b 1
)

REM Parse command line arguments
set ACTION=%1
set STEPS=%2
set VERSION=%3

if "!ACTION!"=="" set ACTION=up

if "!ACTION!"=="up" (
    if "!STEPS!"=="" (
        go run tools/migrate.go -action=up
    ) else (
        go run tools/migrate.go -action=up -steps=!STEPS!
    )
) else if "!ACTION!"=="down" (
    if "!STEPS!"=="" (
        go run tools/migrate.go -action=down
    ) else (
        go run tools/migrate.go -action=down -steps=!STEPS!
    )
) else if "!ACTION!"=="version" (
    go run tools/migrate.go -action=version
) else if "!ACTION!"=="force" (
    if "!VERSION!"=="" (
        echo ERROR: Version required for force action
        echo Usage: migrate.bat force ^<version^>
        exit /b 1
    )
    go run tools/migrate.go -action=force -version=!VERSION!
) else (
    echo Usage: migrate.bat ^<action^> [options]
    echo.
    echo Actions:
    echo   up [steps]      - Apply pending migrations (or N steps)
    echo   down [steps]    - Rollback migrations (or N steps)
    echo   version         - Show current migration version
    echo   force ^<version^> - Force migration to specific version (CAUTION!)
    echo.
    echo Examples:
    echo   migrate.bat up           # Apply all pending migrations
    echo   migrate.bat up 2         # Apply next 2 migrations
    echo   migrate.bat down         # Rollback all migrations
    echo   migrate.bat down 1       # Rollback 1 migration
    echo   migrate.bat version      # Show current version
    echo   migrate.bat force 1      # Force to version 1
    exit /b 1
)
