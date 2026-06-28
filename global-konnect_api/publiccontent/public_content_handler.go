package publiccontent

import (
	"context"
	"net/http"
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

type PricingPlan struct {
	Name        string   `json:"name"`
	Price       string   `json:"price"`
	Description string   `json:"description"`
	Features    []string `json:"features"`
	Popular     bool     `json:"popular"`
	ButtonText  string   `json:"buttonText"`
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

type PricingContent struct {
	Name        string        `json:"name"`
	Tagline     string        `json:"tagline"`
	Description string        `json:"description"`
	Plans       []PricingPlan `json:"plans"`
}

// GetAboutContent retrieves about page content from database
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

// GetPricingContent retrieves pricing page content from database
func GetPricingContent(c *gin.Context) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	pricing, err := GetPricingPageFromDB(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve pricing content"})
		return
	}

	if pricing == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Pricing content not found"})
		return
	}

	c.JSON(http.StatusOK, pricing)
}
