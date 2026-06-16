// src/api/auth.service.ts
import { apiClient } from './client';

// =========================
// TypeScript Interfaces
// =========================

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  full_name: string;
  role: 'seeker' | 'recruiter';
}

export interface GoogleAuthPayload {
  credential: string; // The token from React Google button
  role?: 'seeker' | 'recruiter'; // Needed if creating a new user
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
  token?: string;   // Returned on login/google
  user_id?: string; // Returned on register
  role?: string;
}

// =========================
// Auth Service Methods
// =========================

export const authService = {
  // 1. Standard Email/Password Registration
  register: async (data: RegisterCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/register', data);
    return response.data;
  },

  // 2. Google Sign-In / Sign-Up
  googleAuth: async (data: GoogleAuthPayload): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/google', data);
    return response.data;
  },

  // 3. Standard Email/Password Login
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  // 4. Get Current Logged-In User
  getMe: async (): Promise<{ user: User }> => {
    const response = await apiClient.get<{ user: User }>('/auth/me');
    return response.data;
  }
};