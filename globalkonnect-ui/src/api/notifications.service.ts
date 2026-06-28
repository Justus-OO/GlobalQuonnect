import { apiClient } from './client';

export interface NotificationItem {
  id: string;
  type: string;
  priority: string;
  title: string;
  message: string;
  description?: string;
  channel: string;
  relatedUserId?: string;
  entityType?: string;
  actionUrl?: string;
  isRead: boolean;
  isActioned: boolean;
  createdAt: string;
}

export interface NotificationListResponse {
  notifications: NotificationItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export const notificationService = {
  list: async (params?: { limit?: number; offset?: number; unreadOnly?: boolean; type?: string }): Promise<NotificationListResponse> => {
    const response = await apiClient.get<NotificationListResponse>('/notifications', { params });
    return response.data;
  },

  getUnreadCount: async (): Promise<UnreadCountResponse> => {
    const response = await apiClient.get<UnreadCountResponse>('/notifications/unread-count');
    return response.data;
  },

  markAsRead: async (id: string) => {
    const response = await apiClient.put(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await apiClient.post('/notifications/mark-all-read');
    return response.data;
  },
};
