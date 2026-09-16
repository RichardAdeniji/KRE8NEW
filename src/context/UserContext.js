import React, { createContext, useState, useContext, useEffect } from 'react';
import { API_URL, buildApiUrl } from '../utils/api';
import { normalizeUserFields } from '../utils/helpers';
import { toast } from 'react-toastify';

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

  // Load user from token on mount
  useEffect(() => {
    const token = localStorage.getItem('kre8_token');
    if (token) {
      fetchUserProfile(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserProfile = async (token) => {
    try {
      console.log('Fetching user profile with token:', token ? 'Token exists' : 'No token');
      const response = await fetch(buildApiUrl('/users/profile'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('Profile response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Profile data received:', data);
        console.log('Profile user data fields:', Object.keys(data.user || {}));
        console.log('Setting user and isAuthenticated to true');
        setUser(normalizeUserFields(data.user));
        setIsAuthenticated(true);
        console.log('User state set, isAuthenticated should now be true');
        
        // Check if profile is incomplete and show prompt
        if (!data.user.profileComplete) {
          setTimeout(() => {
            toast.warn('Please complete your profile to unlock all features!', {
              autoClose: 5000
            });
          }, 1000);
        }
      } else {
        console.log('Profile fetch failed, removing token. Status:', response.status);
        localStorage.removeItem('kre8_token');
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Don't remove token on network errors, just set loading to false
      // Only remove token if it's a 401/403 authentication error
      if (error.message && (error.message.includes('401') || error.message.includes('403'))) {
        console.log('Authentication error, removing token');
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
      const payload = userType === 'admin' 
        ? { email: credentials.email, password: credentials.password }
        : { email: credentials.email, password: credentials.password };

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
        console.log('Login successful, user data:', data.user);
        console.log('User data fields:', Object.keys(data.user || {}));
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
      console.log('Admin login attempt for:', email);
      const response = await fetch(buildApiUrl('/auth/admin/login'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      console.log('Admin login response:', response.status, data);

      if (response.ok) {
        localStorage.setItem('kre8_token', data.token);
        setUser(normalizeUserFields(data.user));
        setIsAuthenticated(true);
        console.log('Admin login successful, user set:', data.user);
        return { success: true, user: data.user };
      } else {
        console.log('Admin login failed:', data.message);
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
      console.log('Updating profile with:', updates);
      const token = localStorage.getItem('kre8_token');
      console.log('Token exists:', !!token);
      
      const response = await fetch(buildApiUrl('/users/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      console.log('Update profile response status:', response.status);
      const data = await response.json();
      console.log('Update profile response data:', data);

      if (response.ok) {
        console.log('Profile update successful, updating user state');
        console.log('Updated user data:', data.user);
        setUser(normalizeUserFields(data.user));
        console.log('User state updated, isAuthenticated should remain true');
        return { success: true, user: data.user };
      } else {
        console.log('Profile update failed:', data.message);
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
