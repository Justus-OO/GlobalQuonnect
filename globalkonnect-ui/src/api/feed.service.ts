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
  imageUrl?: string | null;
  image?: string | null;
  mediaPayload?: Record<string, unknown> | null;
  repostedBy?: string;
  commentsList?: PostComment[];
}

export interface SidebarData {
  suggestions: { id: string; name: string; role: string; gradient?: string }[];
  trending: { topic: string; readers: string; trend: 'up' | 'down' | 'neutral' }[];
}

const extractMediaUrl = (payload: unknown): string | null => {
  if (!payload) return null;

  if (typeof payload === 'string') {
    return payload.trim().length > 0 ? payload.trim() : null;
  }

  if (typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const candidates = [
      record.url,
      record.signedUrl,
      record.signed_url,
      record.presignedUrl,
      record.presigned_url,
      record.fileUrl,
      record.file_url,
      record.data,
      record.path,
      record.key,
      record.fileKey,
      record.storageKey,
    ];

    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.trim().length > 0) {
        return candidate.trim();
      }
    }
  }

  return null;
};

const normalizeMediaReference = (mediaReference: string): string => {
  const trimmed = mediaReference.trim();

  if (!trimmed) {
    return trimmed;
  }

  if (trimmed.startsWith('data:') || trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const pathname = decodeURIComponent(parsed.pathname);
    const normalizedPath = pathname.replace(/^\/+/, '');
    if (normalizedPath) {
      return normalizedPath;
    }
  } catch {
    // Fall back to the original value if it is not a valid URL.
  }

  return trimmed;
};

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

// UPDATED: Now supports passing mediaPayload for Polls and explicit multipart headers for files!
  createPost: async (payload: { content: string; postType: string; tags?: string[]; file?: File | null; mediaPayload?: any }) => {
    if (payload.file) {
      const formData = new FormData();
      formData.append('content', payload.content);
      formData.append('postType', payload.postType);
      
      if (payload.tags && payload.tags.length > 0) {
        formData.append('tags', JSON.stringify(payload.tags));
      }
      
      formData.append('media', payload.file);

      // FIX: Explicitly override any global JSON headers in the apiClient 
      // so Axios knows to treat this as a multipart form and attach the boundary.
      const response = await apiClient.post('/feed', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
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
  },

  resolveMediaUrl: async (mediaReference: string): Promise<string | null> => {
    if (!mediaReference || !mediaReference.trim()) {
      return null;
    }

    const cleaned = mediaReference.trim();

    if (cleaned.startsWith('data:') || cleaned.startsWith('/')) {
      return cleaned;
    }

    if (/^https?:\/\//i.test(cleaned)) {
      try {
        const parsed = new URL(cleaned);
        if (parsed.origin === window.location.origin || /(^|[?&])(X-Amz-|Signature|Expires|AWSAccessKeyId|token=)/i.test(parsed.search)) {
          return cleaned;
        }
      } catch {
        // Ignore invalid URLs and continue with backend resolution.
      }
    }

    const normalizedReference = normalizeMediaReference(cleaned);
    const endpointCandidates = [
      { url: '/storage/presigned', params: { fileKey: normalizedReference } },
      { url: '/storage/presigned', params: { key: normalizedReference } },
      { url: '/storage/presigned', params: { path: normalizedReference } },
      { url: '/storage/presigned-url', params: { fileKey: normalizedReference } },
      { url: '/storage/url', params: { fileKey: normalizedReference } },
      { url: '/media/presigned', params: { fileKey: normalizedReference } },
      { url: '/media/presigned-url', params: { fileKey: normalizedReference } },
      { url: '/media/url', params: { fileKey: normalizedReference } },
    ];

    for (const endpoint of endpointCandidates) {
      try {
        const response = await apiClient.get<unknown>(endpoint.url, { params: endpoint.params });
        const resolvedUrl = extractMediaUrl(response.data);
        if (resolvedUrl) {
          return resolvedUrl;
        }
      } catch {
        // Try the next fallback endpoint.
      }
    }

    return null;
  }
};