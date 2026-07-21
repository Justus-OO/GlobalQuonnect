# Database Migrations

This directory contains all database schema migrations for GlobalKonnect API using `golang-migrate`.

## Automatic Migration

Migrations run **automatically** every time you start the application:
```bash
go run main.go
```

The application will:
1. Connect to PostgreSQL
2. Auto-detect pending migrations
3. Apply any unapplied migrations
4. Start the API server

## Manual Migration Commands

If you need to manually manage migrations, use the `migrate` CLI tool:

### Install migrate CLI
```bash
go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest
```

### Apply all pending migrations
```bash
migrate -path ./migrations -database "postgresql://user:password@localhost:5432/dbname?sslmode=disable" up
```

### Rollback all migrations
```bash
migrate -path ./migrations -database "postgresql://user:password@localhost:5432/dbname?sslmode=disable" down
```

### Rollback N migrations
```bash
migrate -path ./migrations -database "postgresql://user:password@localhost:5432/dbname?sslmode=disable" down N
```

### Apply N migrations
```bash
migrate -path ./migrations -database "postgresql://user:password@localhost:5432/dbname?sslmode=disable" up N
```

### Check current migration version
```bash
migrate -path ./migrations -database "postgresql://user:password@localhost:5432/dbname?sslmode=disable" version
```

### Force migration to specific version (use with caution!)
```bash
migrate -path ./migrations -database "postgresql://user:password@localhost:5432/dbname?sslmode=disable" force VERSION
```

## Environment Variables

The application requires the `DATABASE_URL` environment variable:

```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/dbname?sslmode=disable"
```

Or in your `.env` file:
```
DATABASE_URL=postgresql://user:password@localhost:5432/dbname?sslmode=disable
```

## Migration File Structure

- `000001_init_schema.up.sql` - Creates all tables, indexes, and constraints
- `000001_init_schema.down.sql` - Drops all tables in reverse dependency order

## Migration Order

**UP (Creation Order):**
1. System config (no dependencies)
2. Users & Companies (base tables)
3. Admin tables (depend on users/companies)
4. User profiles & relationships
5. Jobs & Applications
6. Messages & Conversations
7. Posts, Comments, Likes, Polls
8. Notifications & Activity logs
9. Public content pages
10. Indexes for performance

**DOWN (Rollback Order):**
- Exact reverse of UP to avoid foreign key constraint violations

## Database Schema Tables

### Core User Management (4 tables)
- `users` - User accounts with credentials
- `companies` - Company information
- `user_profiles` - Extended profile data
- `user_follows` - Following relationships

### Job & Applications (3 tables)
- `jobs` - Job listings
- `job_applications` - Application records
- `application_history` - Application events

### Social Feed (4 tables)
- `posts` - Social posts
- `comments` - Post comments
- `post_likes` - Like tracking
- `poll_votes` - Poll voting

### Messaging (2 tables)
- `conversations` - Chat threads
- `messages` - Individual messages

### Notifications (6 tables)
- `notifications` - User notifications
- `notification_preferences` - User settings
- `notification_delivery_queue` - Email queue
- `notification_analytics` - Notification tracking
- `activity_logs` - User activity audit
- `audit_logs` - Admin action logs

### Admin System (6 tables)
- `admin_user_controls` - User management
- `admin_reports` - Report generation
- `admin_billing_transactions` - Financial records
- `admin_pricing_plans` - Billing plans
- `admin_gateway_events` - Payment events
- `admin_subscription_audit` - Subscription history

### Public Content (8 tables)
- `public_about_pages`, `public_about_values`, `public_about_stats`
- `public_contact_pages`, `public_offices`, `public_contact_methods`
- `public_pricing_pages`, `public_pricing_plans`

### System (1 table)
- `system_configs` - System configuration KV store

## Troubleshooting

### Migrations not running on startup
- Check `DATABASE_URL` is set correctly
- Ensure `migrations` directory exists at the correct path
- Check file permissions on migration files

### "no such file or directory" error
- Verify migrations directory path is relative to application working directory
- The app looks for: `./migrations`, then `../migrations`, then current working directory

### Foreign key constraint violations
- Don't manually edit DOWN migrations
- Always follow the reverse dependency order
- Use `migrate force` only as a last resort

### Can't connect to database
- Verify PostgreSQL is running
- Check DATABASE_URL format
- Ensure user has permissions to create tables and indexes

## Support

For more information about golang-migrate, visit:
https://github.com/golang-migrate/migrate
