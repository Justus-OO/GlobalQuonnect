import { apiClient } from './client';

// =========================
// TypeScript Interfaces
// =========================

export interface Author {
  name: string;
  headline: string;
  avatarGradient: string;
  time: string;
  isAi?: boolean;
}

export interface PostMetrics {
  likes: number;
  comments: number;
  reposts: number;
}

export interface JobCardPayload {
  title: string;
  location: string;
  salary: string;
  match: number;
}

export interface PollPayload {
  options: { text: string; percentage: number }[];
  totalVotes: number;
  userVoted?: boolean;           // Added to track runtime session configuration
  selectedOptionIdx?: number;    // Added to map active checkmark index cleanly
}

export interface Post {
  id: string;
  author: Author;
  content: string;
  type: string; // 'text', 'job', 'poll'
  tags: string[];
  metrics: PostMetrics;
  isLiked: boolean;
  jobCard?: JobCardPayload;
  poll?: PollPayload;
}

export interface SidebarData {
  suggestions: { id: string; name: string; role: string; gradient?: string }[];
  trending: { topic: string; readers: string; trend: 'up' | 'down' | 'neutral' }[];
}

// =========================
// Feed Service Methods
// =========================

export const feedService = {
  getFeed: async (sort: string = 'Top'): Promise<Post[]> => {
    const response = await apiClient.get<Post[]>('/feed', { params: { sort } });
    return response.data;
  },

  getSidebar: async (): Promise<SidebarData> => {
    const response = await apiClient.get<SidebarData>('/feed/sidebar');
    return response.data;
  },

  createPost: async (payload: { content: string; postType: string; tags?: string[] }) => {
    const response = await apiClient.post('/feed', payload);
    return response.data;
  },

  toggleLike: async (postId: string): Promise<{ liked: boolean }> => {
    const response = await apiClient.post<{ liked: boolean }>(`/feed/${postId}/like`);
    return response.data;
  },

  draftAiPost: async (topic: string): Promise<{ draft: string }> => {
    const response = await apiClient.post<{ draft: string }>('/feed/ai-draft', { topic });
    return response.data;
  },

toggleFollow: async (userId: string): Promise<{ following: boolean }> => {
  const response = await apiClient.post(`/feed/user/${userId}/follow`);
  return response.data;
},
votePoll: async (postId: string, optionIndex: number): Promise<{ message: string }> => {
    const response = await apiClient.post<{ message: string }>(`/feed/${postId}/vote`, { optionIndex });
    return response.data;
  },
  getFollowedTags: async (): Promise<string[]> => {
    const response = await apiClient.get<string[]>('/feed/tags');
    return response.data;
  },

  toggleFollowTag: async (tag: string): Promise<{ followed: boolean }> => {
    const response = await apiClient.post<{ followed: boolean }>('/feed/tags/toggle', { tag });
    return response.data;
  }

};