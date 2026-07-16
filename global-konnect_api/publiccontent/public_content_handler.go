package publiccontent

import (
	"context"
	"encoding/json"
	"global-konnect-api/config"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type ValueItem struct {
	Title       string `json:"title"`
	Description string `json:"description"`
}

type StatItem struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

type ContactMethod struct {
	Title string `json:"title"`
	Value string `json:"value"`
}

type AboutContent struct {
	Name      string      `json:"name"`
	Tagline   string      `json:"tagline"`
	Story     string      `json:"story"`
	Mission   string      `json:"mission"`
	Values    []ValueItem `json:"values"`
	Stats     []StatItem  `json:"stats"`
	CTA       string      `json:"cta"`
	CTAButton string      `json:"ctaButton"`
}

type ContactContent struct {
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
}

type PricingPlan struct {
	ID          int      `json:"id"`
	Name        string   `json:"name"`
	Price       string   `json:"price"`
	PriceUSD    float64  `json:"priceUSD"` // Used for the backend billing logic
	Description string   `json:"description"`
	Features    []string `json:"features"`
	Popular     bool     `json:"popular"`
	ButtonText  string   `json:"buttonText"`
}

type PricingContent struct {
	Name        string        `json:"name"`
	Tagline     string        `json:"tagline"`
	Description string        `json:"description"`
	Plans       []PricingPlan `json:"plans"`
}

func GetAboutContent(c *gin.Context) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	about, err := GetAboutPageFromDB(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve about content"})
		return
	}

	if about == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "About content not found"})
		return
	}

	c.JSON(http.StatusOK, about)
}

// GetContactContent retrieves contact page content from database
func GetContactContent(c *gin.Context) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	contact, err := GetContactPageFromDB(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve contact content"})
		return
	}

	if contact == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Contact content not found"})
		return
	}

	c.JSON(http.StatusOK, contact)
}

func GetPricingContent(c *gin.Context) {
	ctx := c.Request.Context()

	// 1. Fetch Page Metadata (Tagline, Title etc.)
	var pageName, tagline, description string
	err := config.DB.QueryRow(ctx, "SELECT name, tagline, description FROM public_pricing_pages LIMIT 1").Scan(&pageName, &tagline, &description)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Pricing page not configured"})
		return
	}

	// 2. Fetch Plans from the table you described
	query := `
		SELECT id, name, price, description, features, popular, button_text 
		FROM public_pricing_plans 
		ORDER BY "order" ASC
	`
	rows, err := config.DB.Query(ctx, query)
	if err != nil {
		slog.Error("Failed to fetch dynamic pricing plans", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	var plans []PricingPlan
	for rows.Next() {
		var p PricingPlan
		var featuresJSON string

		err := rows.Scan(&p.ID, &p.Name, &p.Price, &p.Description, &featuresJSON, &p.Popular, &p.ButtonText)
		if err != nil {
			continue
		}

		// Parse the JSON array string from DB into []string
		if err := json.Unmarshal([]byte(featuresJSON), &p.Features); err != nil {
			p.Features = []string{}
		}

		// Calculate PriceUSD for the frontend (stripping currency symbols)
		cleanPrice := strings.TrimFunc(p.Price, func(r rune) bool { return (r < '0' || r > '9') && r != '.' })
		p.PriceUSD, _ = strconv.ParseFloat(cleanPrice, 64)

		plans = append(plans, p)
	}

	c.JSON(http.StatusOK, PricingContent{
		Name:        pageName,
		Tagline:     tagline,
		Description: description,
		Plans:       plans,
	})
}
