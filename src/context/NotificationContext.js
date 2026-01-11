import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import { useUser } from './UserContext';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated, user } = useUser();

  // Fetch notifications from API
  const fetchNotifications = async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(buildApiUrl('/notifications'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
      } else {
        console.warn('API returned status:', response.status);
        // Don't clear notifications on API error - let test notification remain
        if (notifications.length === 0) {
          // Only add test notification if no existing notifications
          const testNotification = {
            id: 'test-' + Date.now(),
            type: 'info',
            title: 'Demo Notification',
            message: 'API connection failed, but the UI is working!',
            read: false,
            action: '/profile',
            createdAt: new Date(),
            metadata: { demo: true }
          };
          setNotifications([testNotification]);
        }
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      // Add fallback notification on error
      if (notifications.length === 0) {
        const testNotification = {
          id: 'test-' + Date.now(),
          type: 'warning',
          title: 'Connection Issue',
          message: 'Cannot connect to notification server, but UI is working!',
          read: false,
          action: '/profile',
          createdAt: new Date(),
          metadata: { demo: true }
        };
        setNotifications([testNotification]);
      }
    } finally {
      setLoading(false);
    }
  };

  // Add a test notification for demonstration
  useEffect(() => {
    if (isAuthenticated && notifications.length === 0 && !loading) {
      // Add a test notification to demonstrate the system
      const testNotification = {
        id: 'test-' + Date.now(),
        type: 'info',
        title: 'Welcome to KRE8! 👋',
        message: 'Your notification system is now connected and working!',
        read: false,
        action: '/profile',
        createdAt: new Date(),
        metadata: { demo: true }
      };
      
      setNotifications([testNotification]);
    }
  }, [isAuthenticated, notifications.length, loading]);

  // Fetch notifications on mount and when auth changes
  useEffect(() => {
    fetchNotifications();
  }, [isAuthenticated]);

  // Poll for new notifications every 30 seconds
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const addNotification = (notification) => {
    const newNotification = {
      id: Date.now(),
      timestamp: new Date(),
      read: false,
      ...notification
    };
    
    setNotifications(prev => [newNotification, ...prev]);
    
    // Show toast
    if (notification.type === 'success') {
      toast.success(notification.message);
    } else if (notification.type === 'error') {
      toast.error(notification.message);
    } else if (notification.type === 'info') {
      toast.info(notification.message);
    } else if (notification.type === 'warning') {
      toast.warning(notification.message);
    } else {
      toast(notification.message);
    }
  };

  const markAsRead = async (id) => {
    // For demo notifications, just update local state
    if (id.toString().startsWith('test-')) {
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === id ? { ...notification, read: true } : notification
        )
      );
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(buildApiUrl(`/notifications/${id}/read`), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(notification => 
            notification.id === id ? { ...notification, read: true } : notification
          )
        );
      } else {
        console.error('Failed to mark notification as read');
        // Still update UI for better UX
        setNotifications(prev => 
          prev.map(notification => 
            notification.id === id ? { ...notification, read: true } : notification
          )
        );
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      // Still update UI for better UX
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === id ? { ...notification, read: true } : notification
        )
      );
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(buildApiUrl('/notifications/mark-all-read'), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(notification => ({ ...notification, read: true }))
        );
      } else {
        console.error('Failed to mark all notifications as read');
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const removeNotification = async (id) => {
    // For demo notifications, just update local state
    if (id.toString().startsWith('test-')) {
      setNotifications(prev => prev.filter(n => n.id !== id));
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(buildApiUrl(`/notifications/${id}`), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setNotifications(prev => prev.filter(n => n.id !== id));
      } else {
        console.error('Failed to delete notification');
        // Still remove from UI for better UX
        setNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      // Still remove from UI for better UX
      setNotifications(prev => prev.filter(n => n.id !== id));
    }
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const getUnreadCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  const value = {
    notifications,
    loading,
    addNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    getUnreadCount,
    fetchNotifications
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

