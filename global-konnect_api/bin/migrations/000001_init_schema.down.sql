-- Drop tables in REVERSE dependency order to avoid constraint violations

-- Drop public content tables (child tables first)
DROP TABLE IF EXISTS public_pricing_plans;
DROP TABLE IF EXISTS public_pricing_pages;
DROP TABLE IF EXISTS public_contact_methods;
DROP TABLE IF EXISTS public_offices;
DROP TABLE IF EXISTS public_contact_pages;
DROP TABLE IF EXISTS public_about_stats;
DROP TABLE IF EXISTS public_about_values;
DROP TABLE IF EXISTS public_about_pages;

-- Drop notification-related tables (children first)
DROP TABLE IF EXISTS notification_analytics;
DROP TABLE IF EXISTS notification_delivery_queue;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS notification_preferences;
DROP TABLE IF EXISTS notifications;

-- Drop email and credits
DROP TABLE IF EXISTS email_outbox;
DROP TABLE IF EXISTS credit_packages;

-- Drop feed-related tables (children first)
DROP TABLE IF EXISTS poll_votes;
DROP TABLE IF EXISTS post_likes;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS posts;

-- Drop user interactions
DROP TABLE IF EXISTS user_followed_tags;

-- Drop job and applications
DROP TABLE IF EXISTS application_history;
DROP TABLE IF EXISTS job_applications;
DROP TABLE IF EXISTS jobs;

-- Drop messaging
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS conversations;

-- Drop user relationships
DROP TABLE IF EXISTS connections;
DROP TABLE IF EXISTS user_follows;

-- Drop profile
DROP TABLE IF EXISTS user_profiles;

-- Drop admin tables
DROP TABLE IF EXISTS admin_subscription_audit;
DROP TABLE IF EXISTS admin_gateway_events;
DROP TABLE IF EXISTS admin_pricing_plans;
DROP TABLE IF EXISTS admin_billing_transactions;
DROP TABLE IF EXISTS admin_reports;
DROP TABLE IF EXISTS admin_user_controls;

-- Drop companies
DROP TABLE IF EXISTS companies;

-- Drop users (must be last after all FK references)
DROP TABLE IF EXISTS users;

-- Drop system config (can be any order)
DROP TABLE IF EXISTS system_configs;
