// src/api/client.ts
import axios from 'axios';
import { config } from '../config/env';
import { notify } from '../utils/ui';

const AUTH_SESSION_EXPIRED_EVENT = 'auth:session-expired';
let hasShownNetworkWarning = false;

const clearStoredSession = () => {
  if (typeof window === 'undefined') return;

  window.localStorage.removeItem('token');
  window.localStorage.removeItem('auth_user');
  window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
};

const isRecoverableNetworkError = (error: unknown) => {
  if (!axios.isAxiosError(error)) return false;

  const { response, code, message } = error;
  if (!response) {
    return code === 'ERR_NETWORK' || code === 'ECONNABORTED' || message.includes('Network Error') || message.includes('timeout');
  }

  return response.status >= 500;
};

const maybeNotifyNetworkIssue = (error: unknown) => {
  if (hasShownNetworkWarning || !isRecoverableNetworkError(error)) return;

  hasShownNetworkWarning = true;
  notify({
    title: 'Connection issue',
    message: 'We are having trouble reaching the server. Your session will stay active until the connection is restored.',
    type: 'warning',
  });
};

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
    const token = localStorage.getItem('token');

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
apiClient.interceptors.response.use(
  (response) => {
    hasShownNetworkWarning = false;
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized. Logging out...');
      clearStoredSession();
      return Promise.reject(error);
    }

    maybeNotifyNetworkIssue(error);
    return Promise.reject(error);
  }
);