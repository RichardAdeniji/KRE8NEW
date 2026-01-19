import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { buildApiUrl } from '../utils/api';

const NotificationContext = createContext(null);

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load notifications for authenticated users
  useEffect(() => {
    const token = localStorage.getItem('kre8_token');
    if (!token) return;

    const fetchNotifications = async () => {
      try {
        setLoading(true);
        const res = await fetch(buildApiUrl('/notifications'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          // Expecting { success: true, notifications: [...] }
          setNotifications(data.notifications || []);
        }
      } catch (err) {
        console.error('Failed to load notifications:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, []);

  const addNotification = useCallback((notif) => {
    const id = notif.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newNotif = {
      id,
      type: notif.type || 'info',
      title: notif.title || undefined,
      message: notif.message || '',
      action: notif.action || undefined,
      metadata: notif.metadata || undefined,
      read: false,
      createdAt: notif.createdAt || new Date().toISOString(),
    };
    setNotifications((prev) => [newNotif, ...prev]);
  }, []);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const markAsRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const getUnreadCount = useCallback(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  // Convenience helper used by Messages and other features
  const triggerMessageNotification = useCallback((opts = {}) => {
    const { conversationId, title, message } = opts;
    addNotification({
      type: 'new_message',
      title: title || 'New message',
      message: message || 'You have a new message',
      action: conversationId ? `/messages?conversation=${encodeURIComponent(conversationId)}` : '/messages',
    });
  }, [addNotification]);

  const value = {
    notifications,
    loading,
    addNotification,
    removeNotification,
    clearAllNotifications,
    markAsRead,
    markAllAsRead,
    getUnreadCount,
    triggerMessageNotification,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};