package messages

type JobContext struct {
	Title    string `json:"title"`
	Salary   string `json:"salary"`
	Location string `json:"location"`
	Status   string `json:"status"`
	NextStep string `json:"nextStep"`
}

type Message struct {
	ID     string `json:"id"`
	Sender string `json:"sender"` // "me" or "them"
	Text   string `json:"text"`
	Time   string `json:"time"`
	Status string `json:"status"` // "read" or "delivered"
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
	IsAIChat       bool       `json:"isAiChat"` // Used to trigger bot responses
	JobContext     JobContext `json:"jobContext,omitempty"`
	Messages       []Message  `json:"messages,omitempty"`
}
