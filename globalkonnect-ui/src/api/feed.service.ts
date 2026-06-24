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
  id?: string;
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
  userVoted?: boolean;           // Tracks runtime session configuration
  selectedOptionIdx?: number;    // Maps active checkmark index cleanly
}

export interface PostComment {
  id: string;
  author: string;
  text: string;
  time: string;
  avatarGradient: string;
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
  
  // --- Rich Media, Reposts, and Comments ---
  mediaUrl?: string | null;
  repostedBy?: string;
  commentsList?: PostComment[];
}

export interface SidebarData {
  suggestions: { id: string; name: string; role: string; gradient?: string }[];
  trending: { topic: string; readers: string; trend: 'up' | 'down' | 'neutral' }[];
}

// =========================
// Feed Service Methods
// =========================

export const feedService = {
  getFeed: async (sort: string = 'Top', tag?: string): Promise<Post[]> => {
    const params: Record<string, string> = { sort };
    if (tag) {
      params.tag = tag;
    }
    const response = await apiClient.get<Post[]>('/feed', { params });
    return response.data;
  },

  getSidebar: async (): Promise<SidebarData> => {
    const response = await apiClient.get<SidebarData>('/feed/sidebar');
    return response.data;
  },

  // UPDATED: Now supports passing mediaPayload for Polls!
  createPost: async (payload: { content: string; postType: string; tags?: string[]; file?: File | null; mediaPayload?: any }) => {
    if (payload.file) {
      const formData = new FormData();
      formData.append('content', payload.content);
      formData.append('postType', payload.postType);
      
      if (payload.tags && payload.tags.length > 0) {
        formData.append('tags', JSON.stringify(payload.tags));
      }
      
      formData.append('media', payload.file);

      const response = await apiClient.post('/feed', formData);
      return response.data;
    } else {
      // Standard JSON request if no file is attached (Crucial for Polls)
      const response = await apiClient.post('/feed', {
        content: payload.content,
        postType: payload.postType,
        tags: payload.tags || [],
        mediaPayload: payload.mediaPayload || {} // Send Poll data to Go backend
      });
      return response.data;
    }
  },

  toggleLike: async (postId: string): Promise<{ liked: boolean }> => {
    const response = await apiClient.post<{ liked: boolean }>(`/feed/${postId}/like`);
    return response.data;
  },

  addComment: async (postId: string, content: string): Promise<{ message: string }> => {
    const response = await apiClient.post<{ message: string }>(`/feed/${postId}/comment`, { content });
    return response.data;
  },

  repost: async (postId: string): Promise<{ message: string }> => {
    const response = await apiClient.post<{ message: string }>(`/feed/${postId}/repost`);
    return response.data;
  },

  draftAiPost: async (topic: string): Promise<{ draft: string }> => {
    const response = await apiClient.post<{ draft: string }>('/feed/ai-draft', { topic });
    return response.data;
  },

  toggleFollow: async (userId: string): Promise<{ following: boolean }> => {
    const response = await apiClient.post<{ following: boolean }>(`/feed/user/${userId}/follow`);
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