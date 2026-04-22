import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as authService from '../services/authService';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  signup: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

interface Props {
  children: ReactNode;
}

export const AuthProvider: React.FC<Props> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load cached user session for "Fast Path" UI
    const loadCachedUser = async () => {
      try {
        const cachedValue = await AsyncStorage.getItem('user_session');
        if (cachedValue) {
          setUser(JSON.parse(cachedValue));
        }
      } catch (e) {
        console.error("Cache Load Error:", e);
      }
    };
    loadCachedUser();

    // Firebase dynamic listener
    const unsubscribe = authService.onAuthStateChanged((u) => {
      setUser(u);
      setLoading(false);
      
      // Update cache
      if (u) {
        AsyncStorage.setItem('user_session', JSON.stringify(u));
      } else {
        AsyncStorage.removeItem('user_session');
      }
    });

    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    await authService.signIn(email, password);
  };

  const signup = async (email: string, password: string, name: string) => {
    await authService.signUp(email, password, name);
  };

  const logout = async () => {
    await authService.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
