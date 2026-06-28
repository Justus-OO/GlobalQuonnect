# Notification & Activity Logging System

## Overview

The Global Konnect Notification and Activity Logging System provides comprehensive user notification management and audit trail functionality. It includes:

- **Notification System**: In-app notifications with optional email delivery
- **Activity Logging**: Tracks all user actions for audit and compliance
- **Audit Logging**: Admin action logging for accountability
- **Notification Preferences**: User-controlled notification settings with quiet hours support
- **Email Queue**: Reliable email delivery with retry mechanism

## Architecture

### Components

1. **Notification Models** (`notification_model.go`)
   - `Notification`: User notifications
   - `NotificationPreference`: User notification settings
   - Various notification types and priorities

2. **Activity Logging Models** (`activity_log_model.go`)
   - `ActivityLog`: User action tracking
   - `AuditLog`: Admin action tracking
   - Comprehensive activity types

3. **Database Schema** (`notification_schema.go`)
   - Creates all required tables with proper indexing
   - Ensures data integrity with foreign keys
   - Optimized queries with strategic indexes

4. **Notification Handler** (`notification_handler.go`)
   - CRUD operations for notifications
   - Mark as read functionality
   - Unread count tracking

5. **Activity Logging Handler** (`activity_log_handler.go`)
   - Log user activities
   - Log admin actions
   - Retrieve activity logs with filtering

6. **Notification Preferences Handler** (`notification_preferences_handler.go`)
   - Manage user preferences
   - Configure quiet hours
   - Set digest frequency

7. **Notification Service** (`notification_service.go`)
   - Email sending logic
   - Notification queue processing
   - Integration with mailer system

## Security Features

### Access Control
- Users can only view/modify their own notifications and preferences
- Admins can view all activity and audit logs
- Role-based access control enforced at handler level

### Data Protection
- All input validation using Gin binding tags
- SQL injection prevention through parameterized queries
- INET type for IP address storage
- IP address capture for all activities

### Privacy
- Quiet hours support (respects user sleep schedule)
- User-controlled email preferences by notification type
- Digest frequency options (instant, daily, weekly, never)
- Unsubscribe capabilities

## API Endpoints

### Get Notifications
```
GET /api/notifications
Query Parameters:
  - limit: int (default: 20, max: 100)
  - offset: int (default: 0)
  - unreadOnly: boolean (default: false)
  - type: string (notification type)
```

### Get Notification Preferences
```
GET /api/notification-preferences
```

### Update Preferences
```
PUT /api/notification-preferences
```

### Get Activity Logs
```
GET /api/activity-logs
Query Parameters:
  - limit: int (default: 50, max: 500)
  - offset: int (default: 0)
  - type: string
  - status: string
```

See full documentation in DEPLOYMENT_CHECKLIST.md and INTEGRATION_GUIDE.go

## Database Tables

- `notifications` - Main notification table
- `notification_preferences` - User settings
- `activity_logs` - User action tracking
- `audit_logs` - Admin action tracking
- `notification_delivery_queue` - Email queue
- `notification_analytics` - Analytics data

## Integration Steps

1. Initialize schema: Call `InitNotificationSchema()`
2. Set up background workers for email queue and cleanup
3. Configure email templates in database
4. Add logging to existing handlers using `LogActivity()`
5. Send notifications using `SendNotificationWithEmail()`

See INTEGRATION_GUIDE.go for detailed examples.
