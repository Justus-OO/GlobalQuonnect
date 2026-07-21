-- ==============================================================================
-- 1. INDEPENDENT TABLES (No Foreign Keys)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS system_configs (
                                              key VARCHAR(255) PRIMARY KEY,
    value TEXT,
    description TEXT,
    is_secret BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

INSERT INTO system_configs (key, value, description, is_secret) VALUES
    ($$STRIPE_SECRET_KEY$$, $$sk_test_YOUR_STRIPE_TEST_KEY$$, $$Stripe Payment Gateway Secret$$, TRUE),
    ($$MAX_UPLOAD_SIZE_MB$$, $$5$$, $$Max size for CV uploads$$, FALSE),
    ($$SMTP_HOST$$, $$smtp.gmail.com$$, $$Mail server host address$$, FALSE),
    ($$SMTP_PORT$$, $$587$$, $$Mail server port (usually 587 or 465)$$, FALSE),
    ($$STRIPE_WEBHOOK_SECRET$$, $$whsec_YOUR_STRIPE_WEBHOOK_SECRET$$, $$Endpoint URL for Stripe webhook events$$, FALSE),
    ($$SMTP_FROM_NAME$$, $$GlobalKonnect Team$$, $$Default From Name$$, FALSE),
    ($$SMTP_USER$$, $$your_smtp_user@example.com$$, $$SMTP Authentication Username$$, TRUE),
    ($$STRIPE_API_SECRET$$, $$sk_live_YOUR_STRIPE_LIVE_SECRET$$, $$Stripe Secret Key$$, TRUE),
    ($$STRIPE_ENV$$, $$PRODUCTION$$, $$Stripe Environment Mode$$, FALSE),
    ($$STRIPE_ACTIVE$$, $$true$$, $$Stripe Gateway Toggle$$, FALSE),
    ($$NGROK_AUTH_TOKEN$$, $$YOUR_NGROK_AUTH_TOKEN$$, $$Ngrok Authentication Token$$, TRUE),
    ($$MPESA_ACTIVE$$, $$true$$, $$M-Pesa STK Toggle$$, FALSE),
    ($$MPESA_ENV$$, $$SANDBOX$$, $$M-Pesa Environment Mode$$, FALSE),
    ($$APP_NAME$$, $$Moonlight PMS$$, $$The public name of the property management system$$, FALSE),
    ($$APP_LOGO_PATH$$, $$branding/logo.png$$, $$S3/Backblaze path to the company logo$$, FALSE),
    ($$CURRENCY_SYMBOL$$, $$KES$$, $$Default currency for all financial documents$$, FALSE),
    ($$COMPANY_NAME$$, $$Moonlight Management Ltd$$, $$Official registered name of the property owner/manager$$, FALSE),
    ($$COMPANY_LOCATION$$, $$Ruiru, Kiambu County, Kenya$$, $$Physical HQ address for footers$$, FALSE),
    ($$SUPPORT_EMAIL$$, $$support@moonlightpms.com$$, $$Primary contact for tenant inquiries$$, FALSE),
    ($$SUPPORT_PHONE$$, $$+254 700 000 000$$, $$Primary support phone number$$, FALSE),
    ($$OFFICIAL_PAYBILL$$, $$400200$$, $$M-Pesa Paybill number for tenant payments$$, FALSE),
    ($$STRIPE_API_KEY$$, $$pk_live_YOUR_STRIPE_PUBLISHABLE_KEY$$, $$Stripe Publishable Key$$, TRUE),
    ($$MPESA_B2C_COMMAND$$, $$BusinessPayment$$, NULL, FALSE),
    ($$MPESA_C2B_SHORTCODE$$, $$600980$$, $$M-Pesa C2B Manual Paybill$$, TRUE),
    ($$BACKBLAZE_REGION$$, $$us-east-005$$, $$Backblaze Region$$, TRUE),
    ($$BACKBLAZE_ENDPOINT$$, $$https://s3.us-east-005.backblazeb2.com$$, $$Backblaze Endpoint URL$$, TRUE),
    ($$MPESA_PASS_KEY$$, $$YOUR_MPESA_PASSKEY$$, $$M-Pesa LNM Passkey$$, TRUE),
    ($$MPESA_INITIATOR_NAME$$, $$testapi$$, NULL, TRUE),
    ($$MPESA_SHORTCODE$$, $$174379$$, $$M-Pesa Paybill/Shortcode$$, TRUE),
    ($$GOOGLE_CLIENT_ID$$, $$YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com$$, NULL, FALSE),
    ($$PAYSTACK_SECRET_KEY$$, $$sk_live_YOUR_PAYSTACK_SECRET_KEY$$, $$Paystack Secret API Key$$, TRUE),
    ($$MAIL_FROM_NAME$$, $$Moonlight PMS$$, $$Display name for sent emails$$, FALSE),
    ($$MAIL_STARTTLS$$, $$true$$, $$Enable STARTTLS$$, FALSE),
    ($$MAIL_HOST$$, $$smtp.titan.email$$, $$SMTP server host$$, FALSE),
    ($$MAIL_PORT$$, $$465$$, $$SMTP server port$$, FALSE),
    ($$MAIL_SMTP_AUTH$$, $$true$$, $$Enable SMTP authentication$$, FALSE),
    ($$MAIL_PASSWORD$$, $$YOUR_MAIL_PASSWORD$$, $$SMTP auth password (App Password)$$, TRUE),
    ($$MAIL_USERNAME$$, $$your_mail_username@example.com$$, $$SMTP auth username$$, FALSE),
    ($$GEMINI_API_KEY$$, $$YOUR_GEMINI_API_KEY$$, $$Google Gemini Pro API Key$$, TRUE),
    ($$SMTP_PASS$$, $$YOUR_SMTP_PASSWORD$$, $$SMTP Authentication Password$$, TRUE),
    ($$SMTP_FROM_ADDRESS$$, $$noreply@globalquonnect.com$$, $$Default From Address$$, FALSE),
    ($$BACKBLAZE_BUCKET$$, $$Quonect$$, $$Backblaze Bucket Name$$, TRUE),
    ($$stripe_enabled$$, $$true$$, NULL, FALSE),
    ($$paystack_enabled$$, $$true$$, NULL, FALSE),
    ($$BACKBLAZE_KEY_ID$$, $$YOUR_BACKBLAZE_KEY_ID$$, $$Backblaze B2 Access Key ID for document storage$$, TRUE),
    ($$BACKBLAZE_APP_KEY$$, $$YOUR_BACKBLAZE_APP_KEY$$, $$Backblaze B2 Application Key for document storage$$, TRUE),
    ($$mpesa_enabled$$, $$true$$, NULL, FALSE),
    ($$MPESA_CONSUMER_KEY$$, $$YOUR_MPESA_CONSUMER_KEY$$, $$M-Pesa Consumer Key$$, TRUE),
    ($$MPESA_CONSUMER_SECRET$$, $$YOUR_MPESA_CONSUMER_SECRET$$, $$M-Pesa Consumer Secret$$, TRUE),
    ($$MPESA_INITIATOR_PASSWORD$$, $$$$, NULL, TRUE),
    ($$SERVER_BASE_URL$$, $$https://your-production-url.com$$, $$External Server URL for Webhooks$$, TRUE),
    ($$FRONTEND_URL$$, $$http://localhost:5173$$, $$Frontend base URL for links and redirects$$, FALSE),
    ($$DEFAULT_MIN_MATCH_SCORE$$, $$70$$, $$Default minimum match score for new users$$, FALSE),
    ($$DEFAULT_TAX_BRACKET$$, $$30$$, $$Default tax bracket for new users$$, FALSE),
    ($$DEFAULT_CURRENCY$$, $$USD ($)$$, $$Default currency for new users$$, FALSE),
    ($$DEFAULT_CURRENCY_CODE$$, $$USD$$, $$Default currency code for billing and finance flows$$, FALSE),
    ($$CURRENCY_SYMBOL$$, $$KES$$, $$Default currency symbol for finance summaries$$, FALSE),
    ($$FX_RATE_USD_TO_KES$$, $$130$$, $$Default USD to KES exchange rate used by payments and AI context$$, FALSE),
    ($$DEFAULT_AI_TONE$$, $$Professional$$, $$Default AI tone for new users$$, FALSE),
    ($$DEFAULT_IS_PUBLIC$$, $$true$$, $$Default public profile visibility for new users$$, FALSE),
    ($$DEFAULT_ANONYMOUS_MODE$$, $$false$$, $$Default anonymous mode for new users$$, FALSE),
    ($$DEFAULT_PROFILE_COMPANY$$, $$Independent$$, $$Default company label for profile bootstrap$$, FALSE),
    ($$DEFAULT_RECRUITER_PLAN$$, $$Standard$$, $$Default recruiter plan label for dashboard fallback$$, FALSE),
    ($$DEFAULT_CREDITS_TOTAL$$, $$500$$, $$Default credits total shown in recruiter dashboard fallback$$, FALSE),
    ($$DEFAULT_RENEWAL_PLACEHOLDER$$, $$TBD$$, $$Default renewal label for recruiter dashboard fallback$$, FALSE),
    ($$DEFAULT_COMPANY_JOB_QUOTA$$, $$10$$, $$Default team seat quota for recruiter dashboard fallback$$, FALSE)
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    is_secret = EXCLUDED.is_secret;
    
CREATE TABLE IF NOT EXISTS users (
                                     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'local',
    provider_id TEXT,
    profile_picture TEXT,
    is_email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    is_premium BOOLEAN DEFAULT FALSE,
    subscription_plan VARCHAR(255) DEFAULT 'basic',
    company_id UUID,
    email_verification_code VARCHAR(255),
    email_verification_expires TIMESTAMP WITHOUT TIME ZONE,
    reset_password_token VARCHAR(255),
    reset_password_expires TIMESTAMP WITHOUT TIME ZONE,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    credits INTEGER DEFAULT 3,
    is_subscriber BOOLEAN DEFAULT FALSE,
    subscription_expires_at TIMESTAMPTZ
    );

CREATE TABLE IF NOT EXISTS companies (
                                         id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    tax_id VARCHAR(255),
    billing_address TEXT,
    billing_emails JSONB DEFAULT '[]'::jsonb,
    subscription_plan VARCHAR(255) DEFAULT 'Free Tier',
    next_billing_date TIMESTAMP WITHOUT TIME ZONE,
    job_quota_used INTEGER DEFAULT 0,
    job_quota_max INTEGER DEFAULT 10,
    ai_tokens_used INTEGER DEFAULT 0,
    ai_tokens_max INTEGER DEFAULT 500,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    industry VARCHAR(255),
    size VARCHAR(255),
    location VARCHAR(255),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
    );

-- Automatically inject the placeholder company for external job aggregators
INSERT INTO companies (id, name, industry, size)
VALUES ('00000000-0000-0000-0000-000000000000', 'Remotive Aggregator', 'Technology', 'Enterprise')
    ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS credit_packages (
                                               id SERIAL PRIMARY KEY,
                                               name VARCHAR(255) NOT NULL,
    amount NUMERIC NOT NULL,
    currency VARCHAR(255) NOT NULL DEFAULT 'USD',
    credits_amount INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS email_templates (
                                               slug VARCHAR(255) PRIMARY KEY,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

INSERT INTO email_templates (slug, subject, body, description) VALUES
                                                                   ($$password_reset$$, $$Reset your password$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #0f172a;">Password Reset Request</h2>
    <p>Hi {{.Name}},</p>
                                                                       <p>We received a request to reset your password. If you made this request, please click the button below to choose a new password:</p>
    <a href="{{.ResetLink}}" style="display: inline-block; padding: 10px 20px; background-color: #0f172a; color: #fff; text-decoration: none; border-radius: 6px; margin-top: 15px;">Reset Password</a>
    <p style="font-size: 12px; color: #64748b; margin-top: 20px;">If you did not request this, you can safely ignore this email. This link will expire in 15 minutes.</p>
</div>$$, $$Sent when a user requests a password reset$$),
                                                                   ($$application_received$$, $$Application Confirmed: {{.Role}}$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #2563eb;">Application Successfully Submitted</h2>
    <p>Hi {{.Name}},</p>
                                                                       <p>Your application for the <strong>{{.Role}}</strong> position at <strong>{{.Company}}</strong> has been securely transmitted to the hiring team.</p>
                                                                       <p>You can track the real-time status of this application in your Pipeline Dashboard.</p>
                                                                       <a href="{{.DashboardURL}}" style="display: inline-block; padding: 10px 20px; background-color: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1; text-decoration: none; border-radius: 6px; margin-top: 15px; font-weight: bold;">View Pipeline</a>
                                                                       <br/><br/>
                                                                       <p>Best of luck,<br/>The GlobalKonnect Team</p>
                                                                       </div>$$, $$Sent when a user applies for a job$$),
                                                                   ($$application_status_update$$, $$Update on your application at {{.Company}}$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #f59e0b;">Pipeline Status Update</h2>
    <p>Hi {{.Name}},</p>
                                                                       <p>There has been movement on your application for <strong>{{.Role}}</strong> at <strong>{{.Company}}</strong>.</p>
                                                                       <p>Your application status has been updated to: <span style="display: inline-block; background-color: #fef3c7; color: #b45309; padding: 4px 8px; border-radius: 4px; font-weight: bold;">{{.Status}}</span></p>
                                                                       <p>Please log in to your dashboard to review any pending actions or upcoming interview schedules.</p>
                                                                       </div>$$, $$Sent when a recruiter moves the candidate to Interviewing, Offered, etc.$$),
                                                                   ($$new_connection$$, $${{.FollowerName}} is now following you$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #10b981;">New Network Activity</h2>
    <p>Hi {{.Name}},</p>
                                                                       <p><strong>{{.FollowerName}}</strong> ({{.FollowerHeadline}}) recently viewed your profile and decided to follow your updates.</p>
                                                                       <a href="{{.ProfileURL}}" style="display: inline-block; padding: 10px 20px; background-color: #10b981; color: #fff; text-decoration: none; border-radius: 6px; margin-top: 15px;">View Their Profile</a>
                                                                       </div>$$, $$Sent when a user gains a new follower$$),
                                                                   ($$new_message$$, $$New message from {{.SenderName}}$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #8b5cf6;">You have a new message</h2>
    <p>Hi {{.Name}},</p>
                                                                       <p><strong>{{.SenderName}}</strong> sent you a direct message:</p>
                                                                       <blockquote style="border-left: 4px solid #ede9fe; padding-left: 15px; margin-left: 0; color: #4c1d95; font-style: italic;">
                                                                    "{{.MessageSnippet}}..."
                                                                       </blockquote>
                                                                       <a href="{{.ChatURL}}" style="display: inline-block; padding: 10px 20px; background-color: #8b5cf6; color: #fff; text-decoration: none; border-radius: 6px; margin-top: 15px;">Reply Now</a>
                                                                       </div>$$, $$Sent when a user receives a DM$$),
                                                                   ($$premium_upgrade$$, $$Welcome to Premium Passport!$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #f59e0b;">Payment Successful</h2>
    <p>Hi {{.Name}},</p>
                                                                       <p>Thank you for upgrading to <strong>{{.PlanName}}</strong>. Your transaction was successful, and your elite features are now unlocked.</p>
                                                                       <ul>
                                                                       <li>Unlimited AI Cover Letters</li>
                                                                       <li>Priority ATS Sourcing</li>
                                                                       <li>Verified Candidate Badge</li>
                                                                       </ul>
                                                                       <p>You can view and download your receipt directly from your billing portal.</p>
                                                                       <a href="{{.ReceiptURL}}" style="display: inline-block; padding: 10px 20px; background-color: #0f172a; color: #fff; text-decoration: none; border-radius: 6px; margin-top: 15px;">View Receipt</a>
                                                                       </div>$$, $$Sent upon successful Stripe charge for premium upgrade$$),
                                                                   ($$employer_application_delivery$$, $$New Application for {{.Role}} from {{.CandidateName}}$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6;">
    <h2>New Candidate Application</h2>
    <p>Hello Hiring Team,</p>
                                                                       <p>You have received a new application for the <strong>{{.Role}}</strong> position via GlobalKonnect.</p>
                                                                       <p><strong>Candidate:</strong> {{.CandidateName}}<br/>
                                                                       <strong>Contact:</strong> {{.CandidateEmail}}</p>
                                                                       <p>The candidate has attached their profile and cover letter. You can view their full portfolio in your employer dashboard.</p>
                                                                       <br/><p>Powered by GlobalKonnect</p>
                                                                       </div>$$, $$Sent to employers when application_method is EMAIL$$),
                                                                   ($$verify_email$$, $$Verify your GlobalKonnect account$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f1f5f9; border-radius: 16px;">
        <h2 style="color: #2563eb; margin-top: 0;">Verify Your Email Address</h2>
        <p>Hi {{.FullName}},</p>
                                                                       <p>Thank you for registering with GlobalKonnect. To activate your account, please enter the following 6-digit verification code on the verification page:</p>

        <div style="font-size: 36px; font-weight: bold; font-family: monospace; letter-spacing: 12px; color: #0f172a; margin: 30px 0; text-align: center; background: #f8fafc; padding: 24px; border-radius: 12px; border: 2px dashed #cbd5e1;">
            {{.VerificationCode}}
        </div>

        <p style="font-size: 14px; color: #64748b;">This code will expire in 24 hours. If you did not request this, you can safely ignore this email.</p>
        <br/>
        <p>Best regards,<br/><strong>The GlobalKonnect Team</strong></p>
                                                                       </div>$$, $$Sent to new users containing their 6-digit email verification code$$),
                                                                   ($$welcome_email$$, $$Welcome to GlobalKonnect, {{.FullName}}!$$, $$<div style="font-family: sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f1f5f9; border-radius: 16px;">
        <h2 style="color: #2563eb; margin-top: 0;">Welcome to the Network</h2>
        <p>Hi {{.FullName}},</p>
                                                                       <p>Your account has been successfully verified. We are thrilled to have you onboard.</p>
                                                                       <p>To get started, we recommend completing your profile so our AI can automatically match you with top-tier, visa-sponsored opportunities globally.</p>

        <div style="margin-top: 25px; margin-bottom: 25px;">
            <a href="http://localhost:5173/login" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: #fff; font-weight: bold; text-decoration: none; border-radius: 8px;">Log In to Dashboard</a>
        </div>

        <p>Best regards,<br/><strong>The GlobalKonnect Team</strong></p>
                                                                       </div>$$, $$Sent immediately after successful Google Auth or Email Verification$$),
                                                                   ($$application-notification$$, $$New Application: {{.JobTitle}} - {{.ApplicantName}}$$, $$<html><body>
                                                                                                                                                               <h1>New Applicant for {{.JobTitle}}</h1>
     <p><strong>Candidate:</strong> {{.ApplicantName}}</p>
     <h3>Cover Letter:</h3>
     <p>{{.CoverLetter}}</p>
     <a href="{{.ResumeURL}}">Download Resume</a>
   </body></html>$$, NULL)
    ON CONFLICT (slug) DO UPDATE SET
    subject = EXCLUDED.subject,
                              body = EXCLUDED.body,
                              description = EXCLUDED.description;

CREATE TABLE IF NOT EXISTS ai_prompt_templates (
                                                   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purpose VARCHAR(255) NOT NULL,
    system_prompt TEXT NOT NULL,
    user_prompt_template TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS public_about_pages (
                                                  id SERIAL PRIMARY KEY,
                                                  name VARCHAR(255) NOT NULL,
    tagline TEXT NOT NULL,
    story TEXT NOT NULL,
    mission TEXT NOT NULL,
    cta TEXT NOT NULL,
    cta_button VARCHAR(255) NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS public_contact_pages (
                                                    id SERIAL PRIMARY KEY,
                                                    name VARCHAR(255) NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    support_email VARCHAR(255) NOT NULL,
    support_phone VARCHAR(255) NOT NULL,
    headquarters VARCHAR(255) NOT NULL,
    form_title VARCHAR(255) NOT NULL,
    form_subtitle TEXT NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS public_pricing_pages (
                                                    id SERIAL PRIMARY KEY,
                                                    name VARCHAR(255) NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

INSERT INTO public_about_pages (name, tagline, story, mission, cta, cta_button)
VALUES (
    'About GlobalKonnect',
    'A smarter path from opportunity to offer.',
    'GlobalKonnect helps talent and employers connect through AI-assisted recruiting, transparent workflows, and modern hiring tools.',
    'To make hiring more human, faster, and more accessible for every candidate and recruiter.',
    'Start your journey today',
    'Join Now'
) ON CONFLICT DO NOTHING;

INSERT INTO public_contact_pages (name, tagline, description, support_email, support_phone, headquarters, form_title, form_subtitle)
VALUES (
    'Contact GlobalKonnect',
    'We are here to help.',
    'Reach our team for product support, partnership questions, and onboarding assistance.',
    'support@globalkonnect.com',
    '+1 (800) 555-0199',
    'Nairobi, Kenya',
    'Let us know how we can help',
    'Share your details and we will reach out shortly.'
) ON CONFLICT DO NOTHING;

INSERT INTO public_pricing_pages (name, tagline, description)
VALUES (
    'Pricing',
    'Flexible plans for seekers and recruiters.',
    'Choose a plan that fits your hiring volume, AI usage, and collaboration needs.'
) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS admin_gateway_events (
                                                    id UUID PRIMARY KEY,
                                                    gateway TEXT NOT NULL,
                                                    event_type TEXT NOT NULL,
                                                    status_code INTEGER NOT NULL DEFAULT 200,
                                                    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
                                                    processed BOOLEAN NOT NULL DEFAULT FALSE,
                                                    error_message TEXT NOT NULL DEFAULT '',
                                                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS admin_pricing_plans (
                                                   id UUID PRIMARY KEY,
                                                   name TEXT NOT NULL,
                                                   price_cents BIGINT NOT NULL DEFAULT 0,
                                                   currency TEXT NOT NULL DEFAULT 'USD',
                                                   billing_interval TEXT NOT NULL DEFAULT 'monthly',
                                                   job_limit INTEGER,
                                                   ai_token_limit INTEGER NOT NULL DEFAULT 0,
                                                   features JSONB NOT NULL DEFAULT '[]'::jsonb,
                                                   is_popular BOOLEAN NOT NULL DEFAULT FALSE,
                                                   is_active BOOLEAN NOT NULL DEFAULT TRUE,
                                                   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

INSERT INTO admin_pricing_plans (id, name, price_cents, currency, billing_interval, job_limit, ai_token_limit, features, is_popular, is_active)
VALUES
    ('11111111-1111-1111-1111-111111111111'::uuid, 'Starter', 0, 'USD', 'monthly', 5, 50, '[]'::jsonb, FALSE, TRUE),
    ('22222222-2222-2222-2222-222222222222'::uuid, 'Pro', 2900, 'USD', 'monthly', 50, 500, '["priority_support"]'::jsonb, TRUE, TRUE),
    ('33333333-3333-3333-3333-333333333333'::uuid, 'Enterprise', 0, 'USD', 'monthly', 200, 2000, '["team_workspace","priority_support"]'::jsonb, FALSE, TRUE)
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 2. FIRST-LEVEL DEPENDENCIES (Depends on Users, Companies, or Public Pages)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS jobs (
                                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    company TEXT,
    location TEXT NOT NULL,
    salary TEXT DEFAULT '',
    type TEXT DEFAULT 'Full-time',
    work_model TEXT DEFAULT 'Hybrid',
    sponsorship BOOLEAN DEFAULT FALSE,
    logo_gradient TEXT DEFAULT 'from-slate-500 to-slate-700',
    culture JSONB DEFAULT '[]'::jsonb,
    about TEXT DEFAULT '',
    requirements JSONB DEFAULT '[]'::jsonb,
    benefits JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deadline TIMESTAMP WITHOUT TIME ZONE,
    application_method VARCHAR(255) DEFAULT 'INTERNAL',
    apply_target TEXT,
    external_provider_id VARCHAR(255) UNIQUE,
    source VARCHAR(255) DEFAULT 'INTERNAL',
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    internal_id VARCHAR(255) UNIQUE,
    ai_screening_enabled BOOLEAN DEFAULT FALSE,
    status VARCHAR(255) DEFAULT 'Active',
    recruiter_id UUID REFERENCES users(id) ON DELETE SET NULL,
    department VARCHAR(255) DEFAULT 'General',
    urgency VARCHAR(255) DEFAULT 'Normal',
    compliance_json JSONB DEFAULT '{"issues": [], "isCompliant": true}'::jsonb,
    sync_json JSONB DEFAULT '{"indeed": "Pending", "linkedin": "Pending", "internalBoard": "Pending"}'::jsonb,
    anomaly_score INTEGER DEFAULT 0,
    owner_name VARCHAR(255) DEFAULT 'System',
    data_region VARCHAR(255) DEFAULT 'US-East',
    last_audit_at TIMESTAMPTZ DEFAULT NOW(),
    role_level VARCHAR(255) DEFAULT 'Mid-Level',
    company_stage VARCHAR(255) DEFAULT 'Enterprise',
    updated_at TIMESTAMPTZ DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS user_profiles (
                                             user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    headline TEXT DEFAULT '',
    location TEXT DEFAULT '',
    about TEXT DEFAULT '',
    skills JSONB DEFAULT '[]'::jsonb,
    experience JSONB DEFAULT '[]'::jsonb,
    education JSONB DEFAULT '[]'::jsonb,
    links JSONB DEFAULT '{"github": "", "linkedin": "", "portfolio": ""}'::jsonb,
    views INTEGER DEFAULT 0,
    ats_matches INTEGER DEFAULT 98,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    availability_status VARCHAR(255) DEFAULT 'Passive',
    current_company VARCHAR(255) DEFAULT 'Independent',
    visa_required BOOLEAN DEFAULT FALSE,
    education_summary TEXT DEFAULT 'Not specified',
    ai_summary TEXT DEFAULT 'Strong potential candidate.',
    is_searchable BOOLEAN DEFAULT TRUE,
    years_of_experience INTEGER DEFAULT 0,
    expected_salary VARCHAR(255) DEFAULT 'Negotiable',
    company_name TEXT,
    company_tagline TEXT,
    company_location TEXT,
    company_about TEXT,
    company_size TEXT,
    company_industry TEXT,
    company_website TEXT,
    support_email TEXT,
    support_phone TEXT,
    company_offices JSONB DEFAULT '[]'::jsonb,
    social_links JSONB DEFAULT '{}'::jsonb,
    resume_url VARCHAR(255)
    );

CREATE TABLE IF NOT EXISTS user_settings (
                                             user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    min_match_score INTEGER DEFAULT 70,
    tax_bracket INTEGER DEFAULT 30,
    currency VARCHAR(255) DEFAULT 'USD ($)',
    ai_tone VARCHAR(255) DEFAULT 'Professional',
    is_public BOOLEAN DEFAULT TRUE,
    anonymous_mode BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS user_sessions (
                                             id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    device TEXT,
    browser TEXT,
    ip_address TEXT,
    location TEXT,
    is_current BOOLEAN DEFAULT FALSE,
    last_active TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS user_integrations (
                                                 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(255) NOT NULL,
    provider_email TEXT,
    connected_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS user_follows (
                                            follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (follower_id, following_id)
    );

CREATE TABLE IF NOT EXISTS user_followed_tags (
                                                  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_user_tag UNIQUE (user_id, tag)
    );

CREATE TABLE IF NOT EXISTS connections (
                                           requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (requester_id, recipient_id)
    );

CREATE TABLE IF NOT EXISTS saved_candidates (
                                                recruiter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    candidate_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    saved_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (recruiter_id, candidate_id)
    );

CREATE TABLE IF NOT EXISTS conversations (
                                             id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seeker_id UUID REFERENCES users(id) ON DELETE CASCADE,
    recruiter_id UUID REFERENCES users(id) ON DELETE CASCADE,
    job_title TEXT DEFAULT '',
    job_salary TEXT DEFAULT '',
    job_location TEXT DEFAULT '',
    status TEXT DEFAULT 'Active',
    next_step TEXT DEFAULT '',
    is_ai_chat BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS posts (
                                     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    post_type TEXT DEFAULT 'text',
    tags JSONB DEFAULT '[]'::jsonb,
    media_payload JSONB,
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    reposts_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    is_ai BOOLEAN DEFAULT FALSE,
    ai_persona_name TEXT DEFAULT '',
    ai_persona_headline TEXT DEFAULT ''
    );

CREATE TABLE IF NOT EXISTS company_invoices (
                                                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    status VARCHAR(255) NOT NULL DEFAULT 'Paid',
    plan_name VARCHAR(255) NOT NULL,
    payment_method VARCHAR(255),
    pdf_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS payment_methods (
                                               id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    type VARCHAR(255) NOT NULL,
    details VARCHAR(255) NOT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS admin_user_controls (
                                                   user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'Active',
    phone TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    sessions_revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS admin_reports (
                                             id UUID PRIMARY KEY,
                                             name TEXT NOT NULL,
                                             type TEXT NOT NULL,
                                             format TEXT NOT NULL,
                                             generated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'Ready',
    size_bytes BIGINT NOT NULL DEFAULT 0,
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS admin_subscription_audit (
                                                        id UUID PRIMARY KEY,
                                                        company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS admin_billing_transactions (
                                                          id UUID PRIMARY KEY,
                                                          gateway_id TEXT NOT NULL DEFAULT '',
                                                          user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
    amount_cents BIGINT NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'USD',
    method TEXT NOT NULL DEFAULT 'Stripe',
    status TEXT NOT NULL DEFAULT 'Pending',
    category TEXT NOT NULL DEFAULT 'SaaS License',
    description TEXT NOT NULL DEFAULT '',
    raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    refunded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS billing_transactions (
                                                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose VARCHAR(255) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    amount NUMERIC NOT NULL,
    currency VARCHAR(255) NOT NULL,
    gateway VARCHAR(255) NOT NULL,
    gateway_reference VARCHAR(255),
    idempotency_key VARCHAR(255) NOT NULL,
    status VARCHAR(255) DEFAULT 'PENDING',
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS activity_logs (
                                             id UUID PRIMARY KEY,
                                             user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    description TEXT NOT NULL,
    ip_address INET NOT NULL,
    user_agent TEXT,
    resource_type TEXT,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    metadata JSONB,
    error_message TEXT,
    duration_ms BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS audit_logs (
                                          id UUID PRIMARY KEY,
                                          admin_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action_type TEXT NOT NULL,
    target_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    target_type TEXT NOT NULL,
    target_id UUID NOT NULL,
    changes JSONB,
    reason TEXT NOT NULL,
    ip_address INET NOT NULL,
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS notifications (
                                             id UUID PRIMARY KEY,
                                             user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    description TEXT,
    channel TEXT NOT NULL DEFAULT 'in_app',
    related_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    related_entity_id UUID,
    entity_type TEXT,
    action_url TEXT,
    metadata JSONB,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    is_actioned BOOLEAN NOT NULL DEFAULT FALSE,
    actioned_at TIMESTAMPTZ,
    email_sent BOOLEAN NOT NULL DEFAULT FALSE,
    email_sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS notification_preferences (
                                                        id UUID PRIMARY KEY,
                                                        user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    email_on_job_application BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_job_rejection BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_job_accepted BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_profile_view BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_follow_user BOOLEAN NOT NULL DEFAULT FALSE,
    email_on_message BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_admin_alert BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_billing_update BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_security_alert BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_system_maintenance BOOLEAN NOT NULL DEFAULT FALSE,
    in_app_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    push_notifications_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    quiet_hours_start INTEGER CHECK (quiet_hours_start >= 0 AND quiet_hours_start <= 23),
    quiet_hours_end INTEGER CHECK (quiet_hours_end >= 0 AND quiet_hours_end <= 23),
    digest_frequency TEXT NOT NULL DEFAULT 'instant',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS public_about_values (
                                                   id SERIAL PRIMARY KEY,
                                                   about_page_id INTEGER NOT NULL REFERENCES public_about_pages(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    "order" INTEGER DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS public_about_stats (
                                                  id SERIAL PRIMARY KEY,
                                                  about_page_id INTEGER NOT NULL REFERENCES public_about_pages(id) ON DELETE CASCADE,
    label VARCHAR(255) NOT NULL,
    value VARCHAR(255) NOT NULL,
    "order" INTEGER DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS public_offices (
                                              id SERIAL PRIMARY KEY,
                                              contact_page_id INTEGER NOT NULL REFERENCES public_contact_pages(id) ON DELETE CASCADE,
    office VARCHAR(255) NOT NULL,
    "order" INTEGER DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS public_contact_methods (
                                                      id SERIAL PRIMARY KEY,
                                                      contact_page_id INTEGER NOT NULL REFERENCES public_contact_pages(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    value VARCHAR(255) NOT NULL,
    "order" INTEGER DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS public_pricing_plans (
                                                    id SERIAL PRIMARY KEY,
                                                    pricing_page_id INTEGER NOT NULL REFERENCES public_pricing_pages(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    price VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    features TEXT NOT NULL DEFAULT '[]',
    popular BOOLEAN DEFAULT FALSE,
    button_text VARCHAR(255) NOT NULL,
    "order" INTEGER DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    amount NUMERIC NOT NULL DEFAULT 0.00,
    currency VARCHAR(255) NOT NULL DEFAULT 'USD',
    is_active BOOLEAN NOT NULL DEFAULT TRUE
    );

INSERT INTO public_pricing_plans (
    pricing_page_id, name, price, description, features, popular, button_text, "order", amount, currency, is_active
)
SELECT
    p.id,
    'Starter',
    '$0',
    'For individuals exploring the platform and applying to a few jobs.',
    '[]',
    FALSE,
    'Get Started',
    1,
    0.00,
    'USD',
    TRUE
FROM public_pricing_pages p
WHERE p.name = 'Pricing'
ON CONFLICT DO NOTHING;

INSERT INTO public_pricing_plans (
    pricing_page_id, name, price, description, features, popular, button_text, "order", amount, currency, is_active
)
SELECT
    p.id,
    'Pro',
    '$29/mo',
    'For active job seekers who want more visibility, AI-assisted tools, and better matches.',
    '["Unlimited AI resume reviews","Priority applications","Advanced matching"]',
    TRUE,
    'Upgrade',
    2,
    29.00,
    'USD',
    TRUE
FROM public_pricing_pages p
WHERE p.name = 'Pricing'
ON CONFLICT DO NOTHING;

INSERT INTO public_pricing_plans (
    pricing_page_id, name, price, description, features, popular, button_text, "order", amount, currency, is_active
)
SELECT
    p.id,
    'Enterprise',
    'Custom',
    'For recruiting teams and companies that need custom quotas, automation, and support.',
    '["Dedicated workspace","Team controls","Priority support"]',
    FALSE,
    'Contact Sales',
    3,
    0.00,
    'USD',
    TRUE
FROM public_pricing_pages p
WHERE p.name = 'Pricing'
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- 3. SECOND-LEVEL DEPENDENCIES (Depends on Jobs, Posts, Notifications, etc)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS job_applications (
                                                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'Applied',
    applied_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'::jsonb,
    manual_company TEXT DEFAULT '',
    manual_role TEXT DEFAULT '',
    manual_location TEXT DEFAULT '',
    manual_salary TEXT DEFAULT '',
    manual_logo_gradient TEXT DEFAULT 'from-slate-500 to-slate-700',
    match_score INTEGER DEFAULT 0,
    next_step_title TEXT DEFAULT '',
    next_step_date TIMESTAMPTZ,
    notes TEXT DEFAULT '',
    documents JSONB DEFAULT '[]'::jsonb,
    application_fee_paid NUMERIC DEFAULT 0.00,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    interview_date TIMESTAMPTZ,
    stage VARCHAR(255) DEFAULT 'Screening',
    resume_url TEXT
    );

CREATE TABLE IF NOT EXISTS job_views (
                                         id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    viewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    viewed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS email_outbox (
                                            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    template_name TEXT,
    payload JSONB,
    attachments JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'PENDING',
    retries INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS messages (
                                        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    attachment_data JSONB
    );

CREATE TABLE IF NOT EXISTS comments (
                                        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS post_likes (
                                          post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, user_id)
    );

CREATE TABLE IF NOT EXISTS poll_votes (
                                          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    option_index INTEGER NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_poll_vote UNIQUE (post_id, user_id)
    );

CREATE TABLE IF NOT EXISTS notification_delivery_queue (
                                                           id UUID PRIMARY KEY,
                                                           notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_email TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    retry_count INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,
    template_slug TEXT,
    template_data JSONB,
    sent_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

CREATE TABLE IF NOT EXISTS notification_analytics (
                                                      id UUID PRIMARY KEY,
                                                      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    read_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );


-- ==============================================================================
-- 4. THIRD-LEVEL DEPENDENCIES (Depends on Job Applications)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS application_history (
                                                   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE,
    event_type TEXT DEFAULT 'system',
    event_text TEXT NOT NULL,
    event_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL
    );

CREATE TABLE IF NOT EXISTS ai_application_insights (
                                                       id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE,
    match_score INTEGER NOT NULL,
    summary TEXT NOT NULL,
    strengths JSONB DEFAULT '[]'::jsonb,
    gaps_and_weaknesses JSONB DEFAULT '[]'::jsonb,
    recommended_questions JSONB DEFAULT '[]'::jsonb,
    automated_action VARCHAR(255),
    processed_at TIMESTAMPTZ DEFAULT NOW()
    );


-- ==============================================================================
-- 5. INDEXES FOR PERFORMANCE
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_user ON job_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_job ON job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_post ON post_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user ON post_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin ON audit_logs(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON audit_logs(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_notification_queue_status ON notification_delivery_queue(status);
CREATE INDEX IF NOT EXISTS idx_user_followed_tags_user ON user_followed_tags(user_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_post ON poll_votes(post_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_user ON poll_votes(user_id);