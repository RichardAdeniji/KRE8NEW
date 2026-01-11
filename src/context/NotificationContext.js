import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useUser } from './UserContext';
import { buildApiUrl } from '../utils/api';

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
  const [lastMessageCheck, setLastMessageCheck] = useState(Date.now());

  useEffect(() => {
    setLoading(false);
  }, [isAuthenticated]);

  // Check for new messages periodically
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    const checkNewMessages = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(buildApiUrl('/messages/unread-count'), {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          const unreadCount = data.unreadCount || 0;
          
          if (unreadCount > 0) {
            // Check if we already have a message notification
            const hasMessageNotification = notifications.some(n => n.type === 'new_message');
            
            if (!hasMessageNotification) {
              const messageNotification = {
                id: 'message-' + Date.now(),
                type: 'new_message',
                title: 'New Message! 💬',
                message: `You have ${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`,
                read: false,
                action: '/messages',
                createdAt: new Date(),
                metadata: { unreadCount, type: 'message' }
              };
              
              setNotifications(prev => [messageNotification, ...prev]);
              toast.info(`You have ${unreadCount} new message${unreadCount > 1 ? 's' : ''}`);
            } else {
              // Update existing message notification with new count
              setNotifications(prev => 
                prev.map(notification => 
                  notification.type === 'new_message' 
                    ? { 
                        ...notification, 
                        message: `You have ${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`,
                        metadata: { ...notification.metadata, unreadCount }
                      } 
                    : notification
                )
              );
            }
          } else {
            // Remove message notification if no unread messages
            setNotifications(prev => 
              prev.filter(n => n.type !== 'new_message')
            );
          }
        }
      } catch (error) {
        console.error('Error checking messages:', error);
      }
    };

    // Check immediately on mount
    checkNewMessages();
    
    // Then check every 30 seconds
    const interval = setInterval(checkNewMessages, 30000);

    return () => clearInterval(interval);
  }, [isAuthenticated, user?.id]);

  // Add a test notification for demonstration
  useEffect(() => {
    if (isAuthenticated && notifications.length === 0 && !loading) {
      const testNotification = {
        id: 'demo-' + Date.now(),
        type: 'info',
        title: 'Welcome to KRE8! 👋',
        message: 'Your notification system is working! Click to test.',
        read: false,
        action: '/profile',
        createdAt: new Date(),
        metadata: { demo: true }
      };
      setNotifications([testNotification]);
    }
  }, [isAuthenticated, notifications.length, loading]);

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

  const markAsRead = (id) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const getUnreadCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  // Function to trigger message notification (called when new message received)
  const triggerMessageNotification = (message) => {
    const messageNotification = {
      id: 'message-' + Date.now(),
      type: 'new_message',
      title: `New message from ${message.senderName || 'Someone'} 💬`,
      message: message.content || 'You have a new message',
      read: false,
      action: `/messages?conversation=${message.conversationId || message.id}`,
      createdAt: new Date(),
      metadata: { 
        messageId: message.id,
        senderId: message.senderId,
        conversationId: message.conversationId,
        type: 'message'
      }
    };
    
    setNotifications(prev => {
      // Remove existing message notifications to avoid duplicates
      const filtered = prev.filter(n => n.type !== 'new_message');
      return [messageNotification, ...filtered];
    });
    
    toast.info(`New message from ${message.senderName || 'Someone'}`);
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
    triggerMessageNotification
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
