// src/api/client.ts
import axios from 'axios';
import { config } from '../config/env';

// Create a configured instance of axios
export const apiClient = axios.create({
  baseURL: config.apiUrl,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  // Optional: Timeout after 10 seconds
  timeout: 10000, 
});

// Request Interceptor
apiClient.interceptors.request.use(
  (config) => {
    // TODO: Grab token from localStorage or Zustand/Redux store
    const token = localStorage.getItem('token'); 
    
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
apiClient.interceptors.response.use(
  (response) => {
    // Return the response data directly to keep component code clean
    return response;
  },
  (error) => {
    // Centralized error handling (e.g., catching 401 Unauthorized globally)
    if (error.response?.status === 401) {
      console.warn('Unauthorized. Logging out...');
      // TODO: Handle auto-logout or token refresh logic here
    }
    return Promise.reject(error);
  }
);