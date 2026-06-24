package messages

// AttachmentData represents rich media payloads such as images, documents, and polls.
type AttachmentData struct {
	Type     string `json:"type"`
	URL      string `json:"url,omitempty"`
	FileName string `json:"fileName,omitempty"`
	FileSize string `json:"fileSize,omitempty"`
	PollData any    `json:"pollData,omitempty"`
}

type JobContext struct {
	Title    string `json:"title"`
	Salary   string `json:"salary"`
	Location string `json:"location"`
	Status   string `json:"status"`
	NextStep string `json:"nextStep"`
}

type Message struct {
	ID         string          `json:"id"`
	Sender     string          `json:"sender"`
	Text       string          `json:"text"`
	Time       string          `json:"time"`
	Status     string          `json:"status"`
	Attachment *AttachmentData `json:"attachment,omitempty"`
}

type Conversation struct {
	ID             string     `json:"id"`
	Name           string     `json:"name"`
	Role           string     `json:"role"`
	Company        string     `json:"company"`
	AvatarGradient string     `json:"avatarGradient"`
	IsOnline       bool       `json:"isOnline"`
	UnreadCount    int        `json:"unreadCount"`
	LastMessage    string     `json:"lastMessage"`
	Timestamp      string     `json:"timestamp"`
	IsAIChat       bool       `json:"isAiChat"`
	JobContext     JobContext `json:"jobContext,omitempty"`
	Messages       []Message  `json:"messages,omitempty"`
}

type SendMessageInput struct {
	Text       string          `json:"text"`
	Attachment *AttachmentData `json:"attachment"`
}

type StartConversationInput struct {
	TargetUserID string `json:"targetUserId" binding:"required"`
}

type NetworkUser struct {
	ID             string `json:"id"`
	Name           string `json:"name"`
	Role           string `json:"role"`
	AvatarGradient string `json:"avatarGradient"`
}

type AIDraftResponse struct {
	Draft string `json:"draft"`
}
