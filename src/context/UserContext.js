import React, { createContext, useState, useContext, useEffect } from 'react';
import { toast } from 'react-toastify';
import { API_URL, buildApiUrl } from '../utils/api';
import { normalizeUserFields } from '../utils/helpers';

const UserContext = createContext();

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('kre8_token');
    if (token) {
      fetchUserProfile(token);
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const onInactive = () => {
      localStorage.removeItem('kre8_token');
      setUser(null);
      setIsAuthenticated(false);
      toast.error('This account is suspended. Please contact support.');
    };
    window.addEventListener('kre8:account-inactive', onInactive);
    return () => window.removeEventListener('kre8:account-inactive', onInactive);
  }, []);

  const fetchUserProfile = async (token) => {
    try {
      const response = await fetch(buildApiUrl('/users/profile'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUser(normalizeUserFields(data.user));
        setIsAuthenticated(true);
      } else {
        let data = {};
        try { data = await response.json(); } catch (e) { /* ignore */ }
        localStorage.removeItem('kre8_token');
        setUser(null);
        setIsAuthenticated(false);
        if (data.code === 'ACCOUNT_INACTIVE') {
          toast.error('This account is suspended. Please contact support.');
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      if (error.message && (error.message.includes('401') || error.message.includes('403'))) {
        localStorage.removeItem('kre8_token');
        setIsAuthenticated(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      const response = await fetch(buildApiUrl('/auth/register'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('kre8_token', data.token);
        setUser(normalizeUserFields(data.user));
        setIsAuthenticated(true);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const login = async (credentials, userType = 'user') => {
    try {
      const endpoint = userType === 'admin' ? '/auth/admin/login' : '/auth/login';
      const payload = { email: credentials.email, password: credentials.password };

      const response = await fetch(buildApiUrl(endpoint), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('kre8_token', data.token);
        setUser(normalizeUserFields(data.user));
        setIsAuthenticated(true);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const adminLogin = async (email, password) => {
    try {
      const response = await fetch(buildApiUrl('/auth/admin/login'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('kre8_token', data.token);
        setUser(normalizeUserFields(data.user));
        setIsAuthenticated(true);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Admin login error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('kre8_token');
  };

  const updateProfile = async (updates) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/users/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      const data = await response.json();

      if (response.ok) {
        setUser(normalizeUserFields(data.user));
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const refreshProfile = async () => {
    const token = localStorage.getItem('kre8_token');
    if (token) {
      await fetchUserProfile(token);
    }
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    register,
    login,
    adminLogin,
    logout,
    updateProfile,
    refreshProfile,
    setUser,
    setIsAuthenticated,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
