import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'react-toastify';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      message: "New application received for 'Logo Design' gig",
      type: 'new_application',
      timestamp: new Date(Date.now() - 5 * 60000),
      read: false,
      action: '/gig/1/applications'
    },
    {
      id: 2,
      message: "Your application for 'Web Development' was accepted!",
      type: 'application_accepted',
      timestamp: new Date(Date.now() - 2 * 3600000),
      read: false,
      action: '/messages'
    },
    {
      id: 3,
      message: "Profile viewed by 5 potential clients today",
      type: 'info',
      timestamp: new Date(Date.now() - 4 * 3600000),
      read: true,
      action: '/profile'
    },
    {
      id: 4,
      message: "Payment of $500 has been processed",
      type: 'success',
      timestamp: new Date(Date.now() - 24 * 3600000),
      read: true,
      action: '/dashboard'
    },
    {
      id: 5,
      message: "Gig 'Mobile App UI' expires in 2 days",
      type: 'warning',
      timestamp: new Date(Date.now() - 48 * 3600000),
      read: true,
      action: '/gig/2'
    }
  ]);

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

  const value = {
    notifications,
    addNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    getUnreadCount
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

