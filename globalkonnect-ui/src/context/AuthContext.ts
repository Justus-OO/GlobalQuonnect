import { createContext, useContext } from 'react';
import type { User } from '../api/auth.service'; 

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (token: string) => Promise<void>; // Add this
  logout: () => void;                      // Add this
}

export const AuthContext = createContext<AuthContextType>({ 
  user: null, 
  isLoading: true,
  login: async () => {},
  logout: () => {}
});

export const useAuth = () => useContext(AuthContext);