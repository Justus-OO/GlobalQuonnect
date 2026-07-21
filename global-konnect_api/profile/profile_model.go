package profile

import (
	"encoding/json"

	"github.com/google/uuid"
)

// Profile maps perfectly to your React INITIAL_PROFILE state
type Profile struct {
	UserID     uuid.UUID       `json:"-"`    // Hidden from frontend
	Name       string          `json:"name"` // Fetched from users table
	Headline   string          `json:"headline"`
	Location   string          `json:"location"`
	About      string          `json:"about"`
	Skills     json.RawMessage `json:"skills"`
	Experience json.RawMessage `json:"experience"`
	Education  json.RawMessage `json:"education"`
	Links      json.RawMessage `json:"links"`
	Views      int             `json:"views"`
	ATSMatches int             `json:"ats_matches"`

	AvailabilityStatus string `json:"availabilityStatus,omitempty"`
	ExpectedSalary     string `json:"expectedSalary,omitempty"`
	CurrentCompany     string `json:"currentCompany,omitempty"`
	VisaRequired       bool   `json:"visaRequired,omitempty"`
	EducationSummary   string `json:"educationSummary,omitempty"`
	AISummary          string `json:"aiSummary,omitempty"`
	YearsOfExperience  int    `json:"yearsOfExperience,omitempty"`

	CompanyName     string          `json:"companyName"`
	CompanyTagline  string          `json:"companyTagline"`
	CompanyLocation string          `json:"companyLocation"`
	CompanyAbout    string          `json:"companyAbout"`
	CompanySize     string          `json:"companySize"`
	CompanyIndustry string          `json:"companyIndustry"`
	CompanyWebsite  string          `json:"companyWebsite"`
	CompanyHQ       string          `json:"companyHQ"`
	SupportEmail    string          `json:"supportEmail"`
	SupportPhone    string          `json:"supportPhone"`
	CompanyOffices  json.RawMessage `json:"companyOffices"`
	SocialLinks     json.RawMessage `json:"socialLinks"`
}
type UpdateProfileInput struct {
	Name       *string          `json:"name" binding:"omitempty,max=100"`
	Headline   *string          `json:"headline" binding:"omitempty,max=100"`
	Location   *string          `json:"location" binding:"omitempty,max=100"`
	About      *string          `json:"about" binding:"omitempty,max=1000"`
	Skills     *json.RawMessage `json:"skills" binding:"omitempty"`
	Experience *json.RawMessage `json:"experience" binding:"omitempty"`
	Education  *json.RawMessage `json:"education" binding:"omitempty"`
	Links      *json.RawMessage `json:"links" binding:"omitempty"`

	AvailabilityStatus *string `json:"availabilityStatus" binding:"omitempty,max=100"`
	ExpectedSalary     *string `json:"expectedSalary" binding:"omitempty,max=100"`
	CurrentCompany     *string `json:"currentCompany" binding:"omitempty,max=100"`
	VisaRequired       *bool   `json:"visaRequired" binding:"omitempty"`
	EducationSummary   *string `json:"educationSummary" binding:"omitempty,max=500"`
	AISummary          *string `json:"aiSummary" binding:"omitempty,max=1000"`
	YearsOfExperience  *int    `json:"yearsOfExperience" binding:"omitempty,min=0"`
}
