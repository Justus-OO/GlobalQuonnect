import { apiClient } from './client';

// =========================
// TypeScript Interfaces
// =========================

export interface JobContext {
  title: string;
  salary: string;
  location: string;
  status: string;
  nextStep: string;
}

export interface Message {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
  status: 'read' | 'delivered';
}

export interface Conversation {
  id: string;
  name: string;
  role: string;
  company: string;
  avatarGradient: string;
  isOnline: boolean;
  unreadCount: number;
  lastMessage: string;
  timestamp: string;
  isAiChat: boolean;
  jobContext: JobContext;
}

// =========================
// Messages Service Methods
// =========================

export const messagesService = {
  getConversations: async (): Promise<Conversation[]> => {
    const response = await apiClient.get<Conversation[]>('/messages/conversations');
    return response.data;
  },

  getChatHistory: async (id: string): Promise<Message[]> => {
    const response = await apiClient.get<Message[]>(`/messages/${id}`);
    return response.data;
  },

  sendMessage: async (id: string, text: string): Promise<Message> => {
    const response = await apiClient.post<Message>(`/messages/${id}`, { text });
    return response.data;
  },

  getAiDraft: async (id: string): Promise<{ draft: string }> => {
    const response = await apiClient.get<{ draft: string }>(`/messages/${id}/draft`);
    return response.data;
  },

  getAvailableConnections: async (): Promise<{ id: string; name: string; role: string; avatarGradient: string }[]> => {
    const response = await apiClient.get('/messages/connections');
    return response.data;
  },

  startNewConversation: async (targetUserId: string): Promise<{ conversationId: string }> => {
    const response = await apiClient.post('/messages/conversations', { targetUserId });
    return response.data;
  }
};