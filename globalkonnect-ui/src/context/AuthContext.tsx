import React, { useState, useEffect } from 'react';
import { authService, type User } from '../api/auth.service'; 
import { AuthContext } from './AuthContext';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        if (token) {
          const response = await authService.getMe();
          setUser(response.user);
        }
      } catch (error) {
        console.error('Failed to authenticate user', error);
        localStorage.removeItem('token'); 
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, []);

  // 2. The 'value' prop is required here! Make sure it looks exactly like this:
  return (
    <AuthContext.Provider value={{ user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};