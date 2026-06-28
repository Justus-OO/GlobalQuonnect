# Public Content Database System

## Overview
The public content (About, Contact, Pricing) pages are now fully backed by PostgreSQL database instead of hardcoded values. This allows administrators to easily manage public-facing content through the database.

## Database Tables

### About Pages (`public_about_pages`)
Stores the main about page content:
- `name` - Company name
- `tagline` - Company tagline
- `story` - Company story
- `mission` - Company mission
- `cta` - Call to action text
- `cta_button` - CTA button text

Related tables:
- `public_about_values` - Company values with title and description
- `public_about_stats` - Company statistics (label/value pairs)

### Contact Pages (`public_contact_pages`)
Stores main contact page information:
- `name` - Company name
- `tagline` - Page tagline
- `description` - Detailed description
- `support_email` - Support email address
- `support_phone` - Support phone number
- `headquarters` - Headquarters location
- `form_title` - Contact form title
- `form_subtitle` - Contact form subtitle

Related tables:
- `public_offices` - Office locations for the company
- `public_contact_methods` - Various contact methods (Email, Phone, Address, etc.)

### Pricing Pages (`public_pricing_pages`)
Stores pricing page content:
- `name` - Company name
- `tagline` - Pricing page tagline
- `description` - Pricing description

Related tables:
- `public_pricing_plans` - Individual pricing plans with name, price, description, features, and popularity flag

## Architecture

### Backend Components

**`publiccontent/public_content_handler.go`**
- HTTP route handlers for `/api/public/about`, `/api/public/contact`, `/api/public/pricing`
- Retrieves data from database and returns as JSON

**`publiccontent/public_content_model.go`**
- Database query functions: `GetAboutPageFromDB()`, `GetContactPageFromDB()`, `GetPricingPageFromDB()`
- Schema initialization in `InitializePublicContentSchema()` which also drops and recreates tables on startup (for development)
- Joins related tables to build complete content objects

**`publiccontent/public_content_seeder.go`**
- `SeedPublicContent()` function that populates default content on first run
- Only seeds if tables are empty (idempotent)
- Includes default GlobalKonnect company information

### Initialization Flow

1. Backend starts in `main.go`
2. `publiccontent.InitializePublicContentSchema()` is called
   - Drops existing tables (development mode)
   - Creates new tables with proper schema
3. `publiccontent.SeedPublicContent()` is called
   - Inserts default company information if tables are empty
   - Seeds About, Contact, and Pricing pages with starter content

## API Endpoints

### GET `/api/public/about`
Returns the about page content with company story, mission, values, and statistics.

Example response:
```json
{
  "name": "GlobalKonnect",
  "tagline": "Connecting global talent to borderless opportunities",
  "story": "...",
  "mission": "...",
  "values": [
    {"title": "Mission-Driven", "description": "..."}
  ],
  "stats": [
    {"label": "Engineers supported", "value": "50k+"}
  ],
  "cta": "...",
  "ctaButton": "View Open Roles"
}
```

### GET `/api/public/contact`
Returns the contact page content with office locations and contact methods.

Example response:
```json
{
  "name": "GlobalKonnect",
  "tagline": "Let's build the next chapter of global hiring together.",
  "description": "...",
  "supportEmail": "support@globalkonnect.com",
  "supportPhone": "+1 (555) 000-1234",
  "headquarters": "San Francisco, CA",
  "offices": ["London, UK", "Berlin, Germany", "Toronto, Canada"],
  "contactMethods": [
    {"title": "Email Us", "value": "support@globalkonnect.com"}
  ],
  "formTitle": "Send us a message",
  "formSubtitle": "We typically reply within one business day."
}
```

### GET `/api/public/pricing`
Returns the pricing page content with all available plans and features.

Example response:
```json
{
  "name": "GlobalKonnect",
  "tagline": "Choose the plan that fits your momentum.",
  "description": "...",
  "plans": [
    {
      "name": "Starter",
      "price": "$29",
      "description": "...",
      "features": ["Basic Job Access", "Email Alerts", "..."],
      "popular": false,
      "buttonText": "Get Started"
    }
  ]
}
```

## Development Notes

- Tables are automatically dropped and recreated on backend startup (for development convenience)
- In production, remove the drop logic from `InitializePublicContentSchema()` and create a proper migration system
- Features for pricing plans are stored as JSON strings in the database
- Offices and values/stats are stored in separate normalized tables
- All timestamps use PostgreSQL `TIMESTAMP` type with default `CURRENT_TIMESTAMP`

## Future Enhancements

1. **Admin API** - Create endpoints to allow admins to update public content
   - `POST /api/admin/content/about` - Update about page
   - `POST /api/admin/content/contact` - Update contact page
   - `POST /api/admin/content/pricing` - Update pricing page

2. **Database Migrations** - Implement proper schema versioning for production deployments

3. **Caching** - Add Redis caching for public content endpoints (since they don't change frequently)

4. **Internationalization** - Add language support for multi-language deployments
