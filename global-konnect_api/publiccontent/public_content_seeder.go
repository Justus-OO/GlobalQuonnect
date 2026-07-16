package publiccontent

import (
	"context"
	"encoding/json"
	"global-konnect-api/config"
	"log"
	"time"
)

// SeedPublicContent inserts default content into the database if it doesn't exist
func SeedPublicContent() error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	// Check if about page already exists
	var aboutCount int
	err := config.DB.QueryRow(ctx, "SELECT COUNT(*) FROM public_about_pages").Scan(&aboutCount)
	if err != nil {
		return err
	}

	if aboutCount == 0 {
		// Seed About page
		var aboutID int
		err := config.DB.QueryRow(ctx, `
			INSERT INTO public_about_pages (name, tagline, story, mission, cta, cta_button)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id
		`,
			"GlobalQuonnect",
			"Connecting global talent to borderless opportunities",
			"GlobalKonnect was founded on a simple premise: your location should not limit your potential. We combine AI-driven matching, vetted company discovery, and a human-centric application experience to help exceptional professionals reach international roles with confidence.",
			"To make global hiring frictionless for ambitious professionals and the teams that need them.",
			"Join our mission and help shape the next generation of global hiring.",
			"View Open Roles",
		).Scan(&aboutID)

		if err != nil {
			return err
		}

		// Insert values
		values := []struct {
			title       string
			description string
		}{
			{"Mission-Driven", "We are committed to bridging the global talent gap with intelligent technology."},
			{"Transparent", "Trust is our foundation. We believe in open, fair hiring practices for everyone."},
			{"Human-Centric", "Technology should empower people, not replace them. We focus on the candidate journey."},
			{"Innovation", "We constantly push the boundaries of AI to make the job market more efficient."},
		}

		for i, v := range values {
			_, err := config.DB.Exec(ctx, `
				INSERT INTO public_about_values (about_page_id, title, description, "order")
				VALUES ($1, $2, $3, $4)
			`, aboutID, v.title, v.description, i)
			if err != nil {
				return err
			}
		}

		// Insert stats
		stats := []struct {
			label string
			value string
		}{
			{"Engineers supported", "50k+"},
			{"Global hiring partners", "1,200+"},
			{"Visa-assisted placements", "8k+"},
		}

		for i, s := range stats {
			_, err := config.DB.Exec(ctx, `
				INSERT INTO public_about_stats (about_page_id, label, value, "order")
				VALUES ($1, $2, $3, $4)
			`, aboutID, s.label, s.value, i)
			if err != nil {
				return err
			}
		}

		log.Println("✓ About page seeded successfully")
	}

	// Check if contact page already exists
	var contactCount int
	err = config.DB.QueryRow(ctx, "SELECT COUNT(*) FROM public_contact_pages").Scan(&contactCount)
	if err != nil {
		return err
	}

	if contactCount == 0 {
		// Seed Contact page
		var contactID int
		err := config.DB.QueryRow(ctx, `
			INSERT INTO public_contact_pages (name, tagline, description, support_email, support_phone, headquarters, form_title, form_subtitle)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
			RETURNING id
		`,
			"GlobalKonnect",
			"Let's build the next chapter of global hiring together.",
			"Whether you have questions about our platform or need a custom hiring solution, our team is here to help. Reach out and we will respond within 24 hours.",
			"support@globalkonnect.com",
			"+1 (555) 000-1234",
			"San Francisco, CA",
			"Send us a message",
			"We typically reply within one business day.",
		).Scan(&contactID)

		if err != nil {
			return err
		}

		// Insert offices
		offices := []string{"London, UK", "Berlin, Germany", "Toronto, Canada"}
		for i, office := range offices {
			_, err := config.DB.Exec(ctx, `
				INSERT INTO public_offices (contact_page_id, office, "order")
				VALUES ($1, $2, $3)
			`, contactID, office, i)
			if err != nil {
				return err
			}
		}

		// Insert contact methods
		methods := []struct {
			title string
			value string
		}{
			{"Email Us", "support@globalkonnect.com"},
			{"Call Support", "+1 (555) 000-1234"},
			{"Headquarters", "San Francisco, CA"},
			{"Global Offices", "London, Berlin, Toronto"},
		}

		for i, m := range methods {
			_, err := config.DB.Exec(ctx, `
				INSERT INTO public_contact_methods (contact_page_id, title, value, "order")
				VALUES ($1, $2, $3, $4)
			`, contactID, m.title, m.value, i)
			if err != nil {
				return err
			}
		}

		log.Println("✓ Contact page seeded successfully")
	}

	// Check if pricing page already exists
	var pricingCount int
	err = config.DB.QueryRow(ctx, "SELECT COUNT(*) FROM public_pricing_pages").Scan(&pricingCount)
	if err != nil {
		return err
	}

	if pricingCount == 0 {
		// Seed Pricing page
		var pricingID int
		err := config.DB.QueryRow(ctx, `
			INSERT INTO public_pricing_pages (name, tagline, description)
			VALUES ($1, $2, $3)
			RETURNING id
		`,
			"GlobalKonnect",
			"Choose the plan that fits your momentum.",
			"Select the plan that aligns with your career goals. No hidden fees, upgrade or cancel anytime.",
		).Scan(&pricingID)

		if err != nil {
			return err
		}

		// Insert plans
		plans := []struct {
			name        string
			price       string
			description string
			features    []string
			popular     bool
			buttonText  string
		}{
			{
				"Starter",
				"$29",
				"Perfect for individual professionals starting their journey.",
				[]string{"Basic Job Access", "Email Alerts", "Limited AI Matching", "Standard Support"},
				false,
				"Get Started",
			},
			{
				"Pro",
				"$79",
				"The ultimate tool for serious job hunters looking to scale.",
				[]string{"Unlimited Job Access", "Advanced AI Insights", "Auto-Draft CVs", "Priority Support", "Visa Assistance"},
				true,
				"Go Pro",
			},
			{
				"Enterprise",
				"Custom",
				"For recruiting teams and agencies needing full power.",
				[]string{"API Access", "Dedicated Account Manager", "Custom Data Reports", "Team Collaboration", "Custom Branding"},
				false,
				"Contact Sales",
			},
		}

		for i, p := range plans {
			featuresJSON, _ := json.Marshal(p.features)
			_, err := config.DB.Exec(ctx, `
				INSERT INTO public_pricing_plans (pricing_page_id, name, price, description, features, popular, button_text, "order")
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
			`, pricingID, p.name, p.price, p.description, string(featuresJSON), p.popular, p.buttonText, i)
			if err != nil {
				return err
			}
		}

		log.Println("✓ Pricing page seeded successfully")
	}

	return nil
}
