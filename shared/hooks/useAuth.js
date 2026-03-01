import { useState, useEffect, createContext, useContext } from 'react';
import apiClient from '../api/client';

// Create context for authentication
const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load user from token on mount
  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = await apiClient.storage.getItem('kre8_token');
        if (token) {
          await fetchUserProfile();
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error('Error loading user:', error);
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const data = await apiClient.getProfile();
      setUser(data.user);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Token might be invalid, clear it
      await apiClient.storage.removeItem('kre8_token');
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const data = await apiClient.login(email, password);
      
      // Store token
      await apiClient.storage.setItem('kre8_token', data.token);
      
      // Update state
      setUser(data.user);
      setIsAuthenticated(true);
      
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const adminLogin = async (email, password) => {
    try {
      const data = await apiClient.adminLogin(email, password);
      
      // Store token
      await apiClient.storage.setItem('kre8_token', data.token);
      
      // Update state
      setUser(data.user);
      setIsAuthenticated(true);
      
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const register = async (userData) => {
    try {
      const data = await apiClient.register(userData);
      
      // Store token
      await apiClient.storage.setItem('kre8_token', data.token);
      
      // Update state
      setUser(data.user);
      setIsAuthenticated(true);
      
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const logout = async () => {
    try {
      // Clear storage
      await apiClient.storage.removeItem('kre8_token');
      
      // Update state
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const updateProfile = async (updates) => {
    try {
      const data = await apiClient.updateProfile(updates);
      setUser(data.user);
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const refreshProfile = async () => {
    await fetchUserProfile();
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    adminLogin,
    register,
    logout,
    updateProfile,
    refreshProfile,
    setUser,
    setIsAuthenticated,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
