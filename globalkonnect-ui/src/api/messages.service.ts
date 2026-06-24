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

// Added to support rich media payloads from the UI
export interface AttachmentData {
  type: 'image' | 'pdf' | 'poll';
  url?: string;
  fileName?: string;
  fileSize?: string;
  file?: File; // The actual file binary for uploads
  pollData?: {
    question: string;
    options: { id: string; text: string; votes: number }[];
    totalVotes: number;
  };
}

export interface Message {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
  status: 'read' | 'delivered';
  attachment?: AttachmentData; // Optional attachment payload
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

sendMessage: async (id: string, text: string, attachment?: AttachmentData): Promise<Message> => {
    
    // 1. Handle actual binary File uploads (Images / PDFs)
    if (attachment?.file) {
      const formData = new FormData();
      formData.append('text', text);
      formData.append('attachmentType', attachment.type);
      formData.append('file', attachment.file);

      // By passing the FormData object directly and setting Content-Type to undefined,
      // the browser will automatically generate the 'multipart/form-data' header 
      // AND the unique boundary string required for the Go backend.
      const response = await apiClient.post<Message>(`/messages/${id}`, formData, {
        headers: {
          'Content-Type': undefined as any // This forces Axios to let the browser set it
        }
      });
      return response.data;
    }

    // 2. Handle Interactive Polls / Standard Text (Standard JSON)
    const payload: any = { text };
    if (attachment?.type === 'poll' && attachment.pollData) {
      payload.attachment = {
        type: 'poll',
        pollData: attachment.pollData
      };
    }

    const response = await apiClient.post<Message>(`/messages/${id}`, payload);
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
  },

  getMessageableApplicants: async (): Promise<any[]> => {
    const response = await apiClient.get('/recruiter/ats/applicants/messageable');
    return response.data;
  }
};