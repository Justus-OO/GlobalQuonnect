package feed

type Author struct {
	ID             string `json:"id"`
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

type Comment struct {
	ID             string `json:"id"`
	Author         string `json:"author"`
	Text           string `json:"text"`
	Time           string `json:"time"`
	AvatarGradient string `json:"avatarGradient"`
}

type PollOption struct {
	Text       string `json:"text"`
	Percentage int    `json:"percentage"`
}

type Poll struct {
	Options           []PollOption `json:"options"`
	TotalVotes        int          `json:"totalVotes"`
	UserVoted         bool         `json:"userVoted"`
	SelectedOptionIdx any          `json:"selectedOptionIdx,omitempty"`
}

type JobCard struct {
	Title    string `json:"title,omitempty"`
	Location string `json:"location,omitempty"`
	Salary   string `json:"salary,omitempty"`
	Match    int    `json:"match,omitempty"`
}

type Post struct {
	ID           string    `json:"id"`
	Author       Author    `json:"author"`
	Content      string    `json:"content"`
	Tags         []string  `json:"tags"`
	Type         string    `json:"type"`
	Metrics      Metrics   `json:"metrics"`
	IsLiked      bool      `json:"isLiked"`
	CommentsList []Comment `json:"commentsList"`

	MediaURL   string   `json:"mediaUrl,omitempty"`
	RepostedBy string   `json:"repostedBy,omitempty"`
	JobCard    *JobCard `json:"jobCard,omitempty"`
	Poll       *Poll    `json:"poll,omitempty"`
}
