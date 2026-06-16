import { apiClient } from './client';

// ==========================================
// Profile Domain Interfaces
// ==========================================

export interface ProfileData {
  name: string;
  headline: string;
  location: string;
  about: string;
  skills: string[];
  experience: any[];
  education: any[];
  links: { 
    linkedin: string; 
    github: string; 
    portfolio: string 
  };
  views?: number;
  ats_matches?: number;
}

export interface NetworkUser {
  id: string;
  name: string;
  headline: string;
  isFollowing: boolean;
  avatarGradient: string;
}

// ==========================================
// Profile Services Engine
// ==========================================

export const profileService = {
  
  /**
   * Fetch complete user profile data
   */
  getProfile: async (): Promise<ProfileData> => {
    const response = await apiClient.get<ProfileData>('/profile');
    return response.data;
  },

  /**
   * Persist profile updates to the database
   */
  updateProfile: async (data: ProfileData): Promise<ProfileData> => {
    const response = await apiClient.put<ProfileData>('/profile', data);
    return response.data;
  },

  /**
   * Upload and process CV via AI engine
   * Optimized with 45s timeout for high-latency AI inference
   */
  parseCV: async (file: File): Promise<Partial<ProfileData>> => {
    const formData = new FormData();
    formData.append('cv', file);
    
    try {
      const response = await apiClient.post<Partial<ProfileData>>('/profile/parse-cv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 45000, 
      });
      return response.data;
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        throw new Error("CV analysis service is timing out. Please check your connection or try a smaller file.");
      }
      throw error;
    }
  },

  /**
   * Retrieve professional network connections
   */
  getNetwork: async (): Promise<NetworkUser[]> => {
    const response = await apiClient.get<NetworkUser[]>('/network');
    return response.data;
  },

  /**
   * Toggle follow state for network connections
   */
  toggleFollow: async (targetId: string): Promise<{ success: boolean }> => {
    const response = await apiClient.post<{ success: boolean }>(`/network/follow/${targetId}`);
    return response.data;
  },

  /**
   * Trigger premium billing upgrade flow
   */
  upgradePremium: async (): Promise<{ checkoutUrl: string }> => {
    const response = await apiClient.post<{ checkoutUrl: string }>('/billing/upgrade');
    return response.data;
  }
};