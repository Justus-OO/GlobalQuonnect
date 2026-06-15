package feed

type Author struct {
	Name           string `json:"name"`
	Headline       string `json:"headline"`
	AvatarGradient string `json:"avatarGradient"`
	Time           string `json:"time"`
	IsAI           bool   `json:"isAi"`
}

type Metrics struct {
	Likes    int `json:"likes"`
	Comments int `json:"comments"`
	Reposts  int `json:"reposts"`
}

type Post struct {
	ID      string                 `json:"id"`
	Author  Author                 `json:"author"`
	Content string                 `json:"content"`
	Tags    []string               `json:"tags"`
	Type    string                 `json:"type"`
	Metrics Metrics                `json:"metrics"`
	IsLiked bool                   `json:"isLiked"`
	JobCard map[string]interface{} `json:"jobCard,omitempty"`
	Poll    map[string]interface{} `json:"poll,omitempty"`
}
