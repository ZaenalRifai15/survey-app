import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../api/axios';
import { User, RegisterData } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (userData: RegisterData) => Promise<{ success: boolean; error?: any }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkToken();
  }, []);

  const checkToken = async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      if (token) {
        const response = await axiosInstance.get('auth/profile/');
        setUser(response.data);
      }
    } catch (error) {
      console.log('Token check failed:', error);
      await AsyncStorage.multiRemove(['access_token', 'refresh_token']);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await axiosInstance.post('auth/login/', {
        email,
        password,
      });
      
      const { access, refresh } = response.data;
      await AsyncStorage.setItem('access_token', access);
      await AsyncStorage.setItem('refresh_token', refresh);
      
      const userResponse = await axiosInstance.get('auth/profile/');
      setUser(userResponse.data);
      
      return { success: true };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Login gagal' 
      };
    }
  };

  const register = async (userData: RegisterData) => {
    try {
      await axiosInstance.post('auth/register/', userData);
      return { success: true };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.response?.data || 'Registrasi gagal' 
      };
    }
  };

  const logout = async () => {
  try {
    console.log('Clearing auth tokens...');

    // Hapus token dari AsyncStorage
    await AsyncStorage.multiRemove(['access_token', 'refresh_token']);

    console.log('Clearing axios authorization header...');
    delete axiosInstance.defaults.headers.common['Authorization'];

    // Reset user
    setUser(null);
    console.log('Logout complete');
    
  } catch (error) {
    console.error('Logout error:', error);
  }
};


  const refreshUser = async () => {
    try {
      const response = await axiosInstance.get('auth/profile/');
      setUser(response.data);
    } catch (error) {
      console.log('Failed to refresh user:', error);
    }
  };

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      isAuthenticated,
      login, 
      register, 
      logout,
      refreshUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};