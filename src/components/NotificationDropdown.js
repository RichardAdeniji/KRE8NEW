import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaBell, FaCheck, FaTrash, FaTimes } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import './NotificationDropdown.css';

const NotificationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const panelRef = useRef(null);
  const bellButtonRef = useRef(null);
  const [panelStyle, setPanelStyle] = useState(null);
  const navigate = useNavigate();
  const { 
    notifications, 
    loading,
    markAsRead, 
    markAllAsRead, 
    removeNotification, 
    clearAllNotifications,
    getUnreadCount 
  } = useNotifications();

  const unreadCount = getUnreadCount();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isOpen &&
        bellButtonRef.current &&
        panelRef.current &&
        !bellButtonRef.current.contains(event.target) &&
        !panelRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const diff = now - new Date(timestamp);
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success': return <FaCheck style={{ color: '#00ff88' }} />;
      case 'error': return <FaTimes style={{ color: '#ff4444' }} />;
      case 'warning': return '!';
      case 'info': return 'i';
      case 'new_application': return <FaCheck style={{ color: '#00ff88' }} />;
      case 'application_accepted': return <FaCheck style={{ color: '#00ff88' }} />;
      case 'application_rejected': return <FaTimes style={{ color: '#ff4444' }} />;
      case 'new_message': return <FaBell style={{ color: '#4a90e2' }} />;
      default: return <FaBell />;
    }
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsRead(notification.id);
    }
    
    if (notification.action) {
      navigate(notification.action);
      setIsOpen(false);
    }
  };

  const toggleDropdown = () => {
    setIsOpen((prev) => !prev);
  };

  const updatePanelPosition = () => {
    if (!bellButtonRef.current) return;
    const rect = bellButtonRef.current.getBoundingClientRect();

    const width = window.innerWidth <= 768 ? 320 : 400;
    const margin = 8;

    const desiredLeft = rect.right - width;
    const clampedLeft = Math.max(margin, Math.min(desiredLeft, window.innerWidth - width - margin));
    const top = rect.bottom + margin;

    setPanelStyle({
      position: 'fixed',
      top: `${top}px`,
      left: `${clampedLeft}px`,
      width: `${width}px`,
      maxHeight: '500px',
      zIndex: 99999
    });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePanelPosition();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleReposition = () => updatePanelPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  return (
    <div className="notification-dropdown" ref={dropdownRef}>
      <button 
        className="notification-bell"
        onClick={toggleDropdown}
        aria-label="Notifications"
        ref={bellButtonRef}
      >
        <FaBell />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount}</span>
        )}
      </button>

      {isOpen && panelStyle && createPortal(
        <div className="notification-panel" style={panelStyle} ref={panelRef}>
          <div className="notification-header">
            <h3>Notifications</h3>
            <div className="notification-actions">
              {unreadCount > 0 && (
                <button 
                  className="mark-all-read"
                  onClick={markAllAsRead}
                  title="Mark all as read"
                >
                  <FaCheck />
                </button>
              )}
              {notifications.length > 0 && (
                <button 
                  className="clear-all"
                  onClick={clearAllNotifications}
                  title="Clear all"
                >
                  <FaTrash />
                </button>
              )}
              <button 
                className="close-dropdown"
                onClick={() => setIsOpen(false)}
                title="Close"
              >
                <FaTimes />
              </button>
            </div>
          </div>

          <div className="notification-list">
            {loading ? (
              <div className="loading-notifications">
                <FaBell className="loading-icon" />
                <p>Loading notifications...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="no-notifications">
                <FaBell className="no-notifications-icon" />
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${notification.read ? 'read' : 'unread'}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="notification-icon">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="notification-content">
                    {notification.title && (
                      <p className="notification-title">{notification.title}</p>
                    )}
                    <p className="notification-message">{notification.message}</p>
                    <span className="notification-time">
                      {formatTimeAgo(notification.createdAt || notification.timestamp)}
                    </span>
                  </div>
                  <button
                    className="remove-notification"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeNotification(notification.id);
                    }}
                    title="Remove notification"
                  >
                    <FaTimes />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default NotificationDropdown;
