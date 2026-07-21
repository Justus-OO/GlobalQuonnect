import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { authService, type User } from '../api/auth.service';
import { AuthContext } from './AuthContext';

const AUTH_USER_STORAGE_KEY = 'auth_user';

const readStoredUser = (): User | null => {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(AUTH_USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('token');
      window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    }
    setUser(null);
  }, []);

  const fetchUser = useCallback(async () => {
    try {
      const token = typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      const cachedUser = readStoredUser();
      if (cachedUser) {
        setUser(cachedUser);
      }

      const response = await authService.getMe();
      const nextUser = response.user;

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(nextUser));
      }
      setUser(nextUser);
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;

      if (status === 401) {
        clearSession();
        return;
      }

      const cachedUser = readStoredUser();
      setUser(cachedUser ?? null);
      console.warn('Falling back to cached auth state while the server is temporarily unavailable.', error);
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleSessionExpired = () => {
      clearSession();
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);

    const timeoutId = window.setTimeout(() => {
      void fetchUser();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('auth:session-expired', handleSessionExpired);
    };
  }, [clearSession, fetchUser]);

  const login = async (token: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('token', token);
    }
    await fetchUser();
  };

  const logout = () => {
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};