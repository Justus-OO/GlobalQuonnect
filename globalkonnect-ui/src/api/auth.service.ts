import { apiClient } from './client';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterSeekerCredentials {
  email: string;
  password: string;
  full_name: string;
}

export interface RegisterRecruiterCredentials {
  email: string;
  password: string;
  full_name: string;
  company_name: string;
  industry: string;
  company_size: string;
  location: string;
}

export interface GoogleAuthPayload {
  credential: string; 
  role?: 'seeker' | 'recruiter'; 
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  provider: string;
  profile_picture: string;
  is_email_verified: boolean;
  created_at: string;
}

export interface AuthResponse {
  message: string;
  token?: string;   
  user_id?: string;
  company_id?: string; // Added to capture the newly created company ID
  role?: string;
}

export const authService = {
  // 1a. Seeker Registration
  registerSeeker: async (data: RegisterSeekerCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/register/seeker', data);
    return response.data;
  },

  // 1b. Recruiter Registration
  registerRecruiter: async (data: RegisterRecruiterCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/register/recruiter', data);
    return response.data;
  },

  googleAuth: async (data: GoogleAuthPayload): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/google', data);
    return response.data;
  },

  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  getMe: async (): Promise<{ user: User }> => {
    const response = await apiClient.get<{ user: User }>('/auth/me');
    return response.data;
  },

  requestReset: async (data: { email: string }) => {
    const response = await apiClient.post('/auth/request-reset', data);
    return response.data;
  },

  verifyEmail: async (data: { email: string; code: string }) => {
    const response = await apiClient.post('/auth/verify-email', data);
    return response.data;
  },

  resetPassword: async (data: { token: string; new_password: string }) => {
    const response = await apiClient.post('/auth/reset-password', data);
    return response.data;
  },
};