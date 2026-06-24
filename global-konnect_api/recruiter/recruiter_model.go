package recruiter

type ATSJobOption struct {
	ID    string `json:"id"`
	Label string `json:"label"`
}

type AIApplicantAnalysis struct {
	Summary string   `json:"summary"`
	Pros    []string `json:"pros"`
	Cons    []string `json:"cons"`
}

type Applicant struct {
	ID             string              `json:"id"`
	Name           string              `json:"name"`
	JobID          string              `json:"jobId"`
	JobTitle       string              `json:"jobTitle"`
	MatchScore     int                 `json:"matchScore"`
	Stage          string              `json:"stage"`
	AppliedDate    string              `json:"appliedDate"`
	LastActive     string              `json:"lastActive"`
	AvatarInitials string              `json:"avatarInitials"`
	AvatarColor    string              `json:"avatarColor"`
	Experience     string              `json:"experience"`
	Location       string              `json:"location"`
	CurrentRole    string              `json:"currentRole"`
	ExpectedSalary string              `json:"expectedSalary"`
	Skills         []string            `json:"skills"`
	AIAnalysis     AIApplicantAnalysis `json:"aiAnalysis"`
	InterviewDate  string              `json:"interviewDate,omitempty"`
}

type UpdateApplicantStageInput struct {
	Stage         string `json:"stage" binding:"required"`
	InterviewDate string `json:"interviewDate"`
}

type Candidate struct {
	ID             string   `json:"id"`
	Name           string   `json:"name"`
	Headline       string   `json:"headline"`
	Location       string   `json:"location"`
	Experience     int      `json:"experience"`
	Skills         []string `json:"skills"`
	Status         string   `json:"status"`
	ExpectedSalary string   `json:"expectedSalary"`
	CurrentCompany string   `json:"currentCompany"`
	VisaRequired   bool     `json:"visaRequired"`
	Education      string   `json:"education"`
	LastActive     string   `json:"lastActive"`
	AISummary      string   `json:"aiSummary"`
	AvatarInitials string   `json:"avatarInitials"`
	AvatarColor    string   `json:"avatarColor"`
	MatchScore     int      `json:"matchScore"`
	IsSaved        bool     `json:"isSaved"`
}

type InviteCandidateInput struct {
	JobID string `json:"jobId" binding:"required"`
}

type ApplicantResumeResponse struct {
	URL string `json:"url"`
}
