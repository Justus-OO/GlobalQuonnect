package admin

type BillingTransactionStatus string

const (
	BillingTransactionSuccess  BillingTransactionStatus = "Success"
	BillingTransactionFailed   BillingTransactionStatus = "Failed"
	BillingTransactionRefunded BillingTransactionStatus = "Refunded"
	BillingTransactionPending  BillingTransactionStatus = "Pending"
)

type BillingMethod string

const (
	BillingMethodMPesa  BillingMethod = "M-Pesa"
	BillingMethodStripe BillingMethod = "Stripe"
	BillingMethodPayPal BillingMethod = "PayPal"
)

type BillingCategory string

const (
	BillingCategorySaaSLicense BillingCategory = "SaaS License"
	BillingCategoryPayPerPost  BillingCategory = "Pay-Per-Post"
	BillingCategoryAICredits   BillingCategory = "AI Credits"
	BillingCategoryBoost       BillingCategory = "Profile Boost"
)

type SubscriptionStatus string

const (
	SubscriptionStatusActive   SubscriptionStatus = "Active"
	SubscriptionStatusPastDue  SubscriptionStatus = "Past Due"
	SubscriptionStatusCanceled SubscriptionStatus = "Canceled"
)

type BillingTransaction struct {
	ID        string                   `json:"id"`
	GatewayID string                   `json:"gatewayId"`
	User      string                   `json:"user"`
	Company   string                   `json:"company"`
	Amount    float64                  `json:"amount"`
	Currency  string                   `json:"currency"`
	Method    BillingMethod            `json:"method"`
	Status    BillingTransactionStatus `json:"status"`
	Date      string                   `json:"date"`
	Category  BillingCategory          `json:"category"`
}

type BillingSubscription struct {
	ID          string             `json:"id"`
	User        string             `json:"user"`
	Company     string             `json:"company"`
	Tier        string             `json:"tier"`
	Status      SubscriptionStatus `json:"status"`
	MRR         float64            `json:"mrr"`
	RenewalDate string             `json:"renewalDate"`
	JobsPosted  int                `json:"jobsPosted"`
	JobLimit    interface{}        `json:"jobLimit"`
	HealthScore int                `json:"healthScore"`
}

type PricingPlan struct {
	ID              string   `json:"id"`
	Name            string   `json:"name"`
	Price           float64  `json:"price"`
	Currency        string   `json:"currency"`
	BillingInterval string   `json:"billingInterval"`
	JobLimit        *int     `json:"jobLimit,omitempty"`
	AITokenLimit    int      `json:"aiTokenLimit"`
	Features        []string `json:"features"`
	IsPopular       bool     `json:"isPopular"`
	IsActive        bool     `json:"isActive"`
}

type GatewayLog struct {
	ID        string `json:"id"`
	Gateway   string `json:"gateway"`
	Type      string `json:"type"`
	Status    int    `json:"status"`
	Time      string `json:"time"`
	Processed bool   `json:"processed"`
	Error     string `json:"error,omitempty"`
}

type BillingKPIs struct {
	MRR                 string `json:"mrr"`
	ARPU                string `json:"arpu"`
	FailedPayments30d   string `json:"failedPayments30d"`
	ActiveSubscriptions string `json:"activeSubscriptions"`
}

type BillingDashboardResponse struct {
	KPIs          BillingKPIs           `json:"kpis"`
	Transactions  []BillingTransaction  `json:"transactions"`
	Subscriptions []BillingSubscription `json:"subscriptions"`
	PricingPlans  []PricingPlan         `json:"pricingPlans"`
	GatewayLogs   []GatewayLog          `json:"gatewayLogs"`
}

type CreateTransactionInput struct {
	GatewayID string          `json:"gatewayId"`
	UserID    string          `json:"userId"`
	CompanyID string          `json:"companyId"`
	Amount    float64         `json:"amount" binding:"required"`
	Currency  string          `json:"currency"`
	Method    BillingMethod   `json:"method"`
	Status    string          `json:"status"`
	Category  BillingCategory `json:"category"`
	Description string        `json:"description"`
}

type RefundTransactionInput struct {
	Reason string  `json:"reason"`
	Amount *float64 `json:"amount,omitempty"`
}

type BulkBillingActionInput struct {
	IDs    []string `json:"ids" binding:"required"`
	Action string   `json:"action" binding:"required"`
}

type UpdateSubscriptionPlanInput struct {
	Tier string `json:"tier" binding:"required"`
}

type GrantCreditsInput struct {
	JobCredits int `json:"jobCredits"`
	AITokens   int `json:"aiTokens"`
}

type UpsertPricingPlanInput struct {
	Name            string   `json:"name" binding:"required"`
	Price           float64  `json:"price"`
	Currency        string   `json:"currency"`
	BillingInterval string   `json:"billingInterval"`
	JobLimit        *int     `json:"jobLimit"`
	AITokenLimit    int      `json:"aiTokenLimit"`
	Features        []string `json:"features"`
	IsPopular       bool     `json:"isPopular"`
	IsActive        *bool    `json:"isActive"`
}

type GatewayEventInput struct {
	Gateway    string                 `json:"gateway" binding:"required"`
	Type       string                 `json:"type" binding:"required"`
	Status     int                    `json:"status"`
	Payload    map[string]interface{} `json:"payload"`
	Processed  bool                   `json:"processed"`
	Error      string                 `json:"error"`
}
