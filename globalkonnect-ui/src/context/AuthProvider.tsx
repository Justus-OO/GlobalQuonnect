import React, { useState, useEffect, useCallback } from 'react';
import { authService, type User } from '../api/auth.service'; 
import { AuthContext } from './AuthContext';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // We wrap the fetch logic in useCallback so we can reuse it
  const fetchUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const response = await authService.getMe();
        setUser(response.user);
      }
    } catch (error) {
      console.error('Failed to authenticate user', error);
      localStorage.removeItem('token'); 
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Run on initial load
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // --- NEW: Login Function ---
  const login = async (token: string) => {
    localStorage.setItem('token', token); // Save token
    await fetchUser(); // Immediately update the user state
  };

  // --- NEW: Logout Function ---
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  // Pass the new functions into the provider value
  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};