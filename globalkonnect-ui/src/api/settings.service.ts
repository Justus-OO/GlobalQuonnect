import { apiClient } from './client';

export interface AIDiscoveryPrefs {
  minMatchScore: number;
  taxBracket: number;
  currency: string;
  aiTone: string;
}

export interface PrivacyPrefs {
  isPublic: boolean;
  anonymousMode: boolean;
}

export interface ActiveSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  ip: string;
  lastActive: string;
  isCurrent: boolean;
}

export const settingsService = {
  // Fetch combined settings (Removed trailing slash to match Go router exactly)
  getUserSettings: async () => {
    const res = await apiClient.get('/settings');
    return res.data;
  },

  // Security
  updatePassword: async (data: any) => {
    const res = await apiClient.put('/settings/security/password', data);
    return res.data;
  },
  getActiveSessions: async (): Promise<ActiveSession[]> => {
    const res = await apiClient.get('/settings/security/sessions');
    return res.data;
  },
  revokeSession: async (id: string) => {
    const res = await apiClient.delete(`/settings/security/sessions/${id}`);
    return res.data;
  },

  // Preferences
  updateAIDiscovery: async (data: AIDiscoveryPrefs) => {
    const res = await apiClient.put('/settings/discovery', data);
    return res.data;
  },
  updatePrivacy: async (data: PrivacyPrefs) => {
    const res = await apiClient.put('/settings/privacy', data);
    return res.data;
  },

  // Integrations
  getIntegrations: async () => {
    const res = await apiClient.get('/settings/integrations');
    return res.data;
  },
  disconnectIntegration: async (provider: string) => {
    const res = await apiClient.delete(`/settings/integrations/${provider}`);
    return res.data;
  },

  // Danger Zone
  exportDataUrl: () => {
    // Ensure the token is passed if your backend requires it for the download route.
    // Usually, file downloads via href bypass standard interceptors, so you might need a token query param:
    const token = localStorage.getItem('token');
    return `${apiClient.defaults.baseURL}/settings/export?token=${token}`; 
  },
  deleteAccount: async () => {
    const res = await apiClient.delete('/settings/account');
    return res.data;
  }
};