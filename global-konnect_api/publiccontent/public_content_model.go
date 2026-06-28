package publiccontent

import (
	"context"
	"database/sql"
	"encoding/json"
	"global-konnect-api/config"
	"log"
	"time"
)

// Database models for public content tables

type AboutPage struct {
	ID        int         `json:"id"`
	Name      string      `json:"name"`
	Tagline   string      `json:"tagline"`
	Story     string      `json:"story"`
	Mission   string      `json:"mission"`
	Values    []ValueItem `json:"values"`
	Stats     []StatItem  `json:"stats"`
	CTA       string      `json:"cta"`
	CTAButton string      `json:"ctaButton"`
	UpdatedAt time.Time   `json:"updatedAt"`
}

type ContactPage struct {
	ID             int             `json:"id"`
	Name           string          `json:"name"`
	Tagline        string          `json:"tagline"`
	Description    string          `json:"description"`
	SupportEmail   string          `json:"supportEmail"`
	SupportPhone   string          `json:"supportPhone"`
	Headquarters   string          `json:"headquarters"`
	Offices        []string        `json:"offices"`
	ContactMethods []ContactMethod `json:"contactMethods"`
	FormTitle      string          `json:"formTitle"`
	FormSubtitle   string          `json:"formSubtitle"`
	UpdatedAt      time.Time       `json:"updatedAt"`
}

type PricingPage struct {
	ID          int           `json:"id"`
	Name        string        `json:"name"`
	Tagline     string        `json:"tagline"`
	Description string        `json:"description"`
	Plans       []PricingPlan `json:"plans"`
	UpdatedAt   time.Time     `json:"updatedAt"`
}

type PricingPlanDB struct {
	ID            int      `json:"id"`
	PricingPageID int      `json:"-"`
	Name          string   `json:"name"`
	Price         string   `json:"price"`
	Description   string   `json:"description"`
	Features      []string `json:"features"`
	Popular       bool     `json:"popular"`
	ButtonText    string   `json:"buttonText"`
	Order         int      `json:"order"`
}

type ValueItemDB struct {
	ID          int    `json:"id"`
	AboutPageID int    `json:"-"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Order       int    `json:"order"`
}

type StatItemDB struct {
	ID          int    `json:"id"`
	AboutPageID int    `json:"-"`
	Label       string `json:"label"`
	Value       string `json:"value"`
	Order       int    `json:"order"`
}

type ContactMethodDB struct {
	ID            int    `json:"id"`
	ContactPageID int    `json:"-"`
	Title         string `json:"title"`
	Value         string `json:"value"`
	Order         int    `json:"order"`
}

// InitializePublicContentSchema creates the necessary tables if they don't exist
func InitializePublicContentSchema() error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	// Drop existing tables to recreate with correct schema (development only)
	dropQueries := []string{
		"DROP TABLE IF EXISTS public_offices;",
		"DROP TABLE IF EXISTS public_pricing_plans;",
		"DROP TABLE IF EXISTS public_pricing_pages;",
		"DROP TABLE IF EXISTS public_contact_methods;",
		"DROP TABLE IF EXISTS public_contact_pages;",
		"DROP TABLE IF EXISTS public_about_stats;",
		"DROP TABLE IF EXISTS public_about_values;",
		"DROP TABLE IF EXISTS public_about_pages;",
	}

	for _, query := range dropQueries {
		if _, err := config.DB.Exec(ctx, query); err != nil {
			log.Printf("Warning: Could not drop table: %v", err)
		}
	}

	queries := []string{
		// About page table
		`CREATE TABLE IF NOT EXISTS public_about_pages (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			tagline TEXT NOT NULL,
			story TEXT NOT NULL,
			mission TEXT NOT NULL,
			cta TEXT NOT NULL,
			cta_button VARCHAR(100) NOT NULL,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,

		// About page values
		`CREATE TABLE IF NOT EXISTS public_about_values (
			id SERIAL PRIMARY KEY,
			about_page_id INTEGER NOT NULL REFERENCES public_about_pages(id) ON DELETE CASCADE,
			title VARCHAR(100) NOT NULL,
			description TEXT NOT NULL,
			"order" INTEGER DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,

		// About page stats
		`CREATE TABLE IF NOT EXISTS public_about_stats (
			id SERIAL PRIMARY KEY,
			about_page_id INTEGER NOT NULL REFERENCES public_about_pages(id) ON DELETE CASCADE,
			label VARCHAR(100) NOT NULL,
			value VARCHAR(100) NOT NULL,
			"order" INTEGER DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,

		// Contact page table
		`CREATE TABLE IF NOT EXISTS public_contact_pages (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			tagline TEXT NOT NULL,
			description TEXT NOT NULL,
			support_email VARCHAR(255) NOT NULL,
			support_phone VARCHAR(20) NOT NULL,
			headquarters VARCHAR(255) NOT NULL,
			form_title VARCHAR(255) NOT NULL,
			form_subtitle TEXT NOT NULL,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,

		// Contact page offices
		`CREATE TABLE IF NOT EXISTS public_offices (
			id SERIAL PRIMARY KEY,
			contact_page_id INTEGER NOT NULL REFERENCES public_contact_pages(id) ON DELETE CASCADE,
			office VARCHAR(255) NOT NULL,
			"order" INTEGER DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
		`CREATE TABLE IF NOT EXISTS public_contact_methods (
			id SERIAL PRIMARY KEY,
			contact_page_id INTEGER NOT NULL REFERENCES public_contact_pages(id) ON DELETE CASCADE,
			title VARCHAR(100) NOT NULL,
			value VARCHAR(255) NOT NULL,
			"order" INTEGER DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,

		// Pricing page table
		`CREATE TABLE IF NOT EXISTS public_pricing_pages (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			tagline TEXT NOT NULL,
			description TEXT NOT NULL,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,

		// Pricing plans
		`CREATE TABLE IF NOT EXISTS public_pricing_plans (
			id SERIAL PRIMARY KEY,
			pricing_page_id INTEGER NOT NULL REFERENCES public_pricing_pages(id) ON DELETE CASCADE,
			name VARCHAR(100) NOT NULL,
			price VARCHAR(50) NOT NULL,
			description TEXT NOT NULL,
			features TEXT NOT NULL DEFAULT '[]',
			popular BOOLEAN DEFAULT FALSE,
			button_text VARCHAR(100) NOT NULL,
			"order" INTEGER DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
	}

	for _, query := range queries {
		if _, err := config.DB.Exec(ctx, query); err != nil {
			log.Printf("Error executing schema query: %v", err)
			return err
		}
	}

	log.Println("✓ Public content schema initialized successfully")
	return nil
}

// GetAboutPageFromDB retrieves the about page from database
func GetAboutPageFromDB(ctx context.Context) (*AboutPage, error) {
	var about AboutPage

	err := config.DB.QueryRow(ctx, `
		SELECT id, name, tagline, story, mission, cta, cta_button, updated_at
		FROM public_about_pages
		ORDER BY id DESC
		LIMIT 1
	`).Scan(&about.ID, &about.Name, &about.Tagline, &about.Story, &about.Mission, &about.CTA, &about.CTAButton, &about.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}

	// Fetch values
	valueRows, err := config.DB.Query(ctx, `
		SELECT id, title, description, "order"
		FROM public_about_values
		WHERE about_page_id = $1
		ORDER BY "order"
	`, about.ID)
	if err != nil {
		return nil, err
	}
	defer valueRows.Close()

	for valueRows.Next() {
		var v ValueItemDB
		if err := valueRows.Scan(&v.ID, &v.Title, &v.Description, &v.Order); err != nil {
			return nil, err
		}
		about.Values = append(about.Values, ValueItem{Title: v.Title, Description: v.Description})
	}

	// Fetch stats
	statRows, err := config.DB.Query(ctx, `
		SELECT id, label, value, "order"
		FROM public_about_stats
		WHERE about_page_id = $1
		ORDER BY "order"
	`, about.ID)
	if err != nil {
		return nil, err
	}
	defer statRows.Close()

	for statRows.Next() {
		var s StatItemDB
		if err := statRows.Scan(&s.ID, &s.Label, &s.Value, &s.Order); err != nil {
			return nil, err
		}
		about.Stats = append(about.Stats, StatItem{Label: s.Label, Value: s.Value})
	}

	return &about, nil
}

// GetContactPageFromDB retrieves the contact page from database
func GetContactPageFromDB(ctx context.Context) (*ContactPage, error) {
	var contact ContactPage

	err := config.DB.QueryRow(ctx, `
		SELECT id, name, tagline, description, support_email, support_phone, headquarters, form_title, form_subtitle, updated_at
		FROM public_contact_pages
		ORDER BY id DESC
		LIMIT 1
	`).Scan(&contact.ID, &contact.Name, &contact.Tagline, &contact.Description, &contact.SupportEmail, &contact.SupportPhone, &contact.Headquarters, &contact.FormTitle, &contact.FormSubtitle, &contact.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}

	// Fetch offices
	officeRows, err := config.DB.Query(ctx, `
		SELECT id, office, "order"
		FROM public_offices
		WHERE contact_page_id = $1
		ORDER BY "order"
	`, contact.ID)
	if err != nil {
		return nil, err
	}
	defer officeRows.Close()

	for officeRows.Next() {
		var id, order int
		var office string
		if err := officeRows.Scan(&id, &office, &order); err != nil {
			return nil, err
		}
		contact.Offices = append(contact.Offices, office)
	}

	// Fetch contact methods
	methodRows, err := config.DB.Query(ctx, `
		SELECT id, title, value, "order"
		FROM public_contact_methods
		WHERE contact_page_id = $1
		ORDER BY "order"
	`, contact.ID)
	if err != nil {
		return nil, err
	}
	defer methodRows.Close()

	for methodRows.Next() {
		var m ContactMethodDB
		if err := methodRows.Scan(&m.ID, &m.Title, &m.Value, &m.Order); err != nil {
			return nil, err
		}
		contact.ContactMethods = append(contact.ContactMethods, ContactMethod{Title: m.Title, Value: m.Value})
	}

	return &contact, nil
}

// GetPricingPageFromDB retrieves the pricing page from database
func GetPricingPageFromDB(ctx context.Context) (*PricingPage, error) {
	var pricing PricingPage

	err := config.DB.QueryRow(ctx, `
		SELECT id, name, tagline, description, updated_at
		FROM public_pricing_pages
		ORDER BY id DESC
		LIMIT 1
	`).Scan(&pricing.ID, &pricing.Name, &pricing.Tagline, &pricing.Description, &pricing.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}

	// Fetch plans
	planRows, err := config.DB.Query(ctx, `
		SELECT id, name, price, description, features, popular, button_text, "order"
		FROM public_pricing_plans
		WHERE pricing_page_id = $1
		ORDER BY "order"
	`, pricing.ID)
	if err != nil {
		return nil, err
	}
	defer planRows.Close()

	for planRows.Next() {
		var p PricingPlanDB
		var featuresJSON string
		if err := planRows.Scan(&p.ID, &p.Name, &p.Price, &p.Description, &featuresJSON, &p.Popular, &p.ButtonText, &p.Order); err != nil {
			return nil, err
		}

		// Parse features JSON
		var features []string
		if err := json.Unmarshal([]byte(featuresJSON), &features); err != nil {
			features = []string{}
		}

		pricing.Plans = append(pricing.Plans, PricingPlan{
			Name:        p.Name,
			Price:       p.Price,
			Description: p.Description,
			Features:    features,
			Popular:     p.Popular,
			ButtonText:  p.ButtonText,
		})
	}

	return &pricing, nil
}
