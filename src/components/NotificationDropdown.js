import React, { useState, useRef } from 'react';
import { FaBell, FaCheck, FaTrash, FaTimes } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import './NotificationDropdown.css';

const NotificationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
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
  const handleClickOutside = (event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setIsOpen(false);
    }
  };

  React.useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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
    console.log('Notification clicked:', notification);
    if (!notification.read) {
      markAsRead(notification.id);
    }
    
    if (notification.action) {
      navigate(notification.action);
      setIsOpen(false);
    }
  };

  const handleBellClick = () => {
    console.log('Bell clicked! Current isOpen:', isOpen);
    console.log('About to set isOpen to:', !isOpen);
    console.log('Notifications count:', notifications.length);
    setIsOpen(!isOpen);
    console.log('After setIsOpen call');
  };

  console.log('NotificationDropdown render - unreadCount:', unreadCount, 'loading:', loading, 'notifications:', notifications.length);

  return (
    <div className="notification-dropdown" ref={dropdownRef}>
      <button 
        className="notification-bell"
        onClick={handleBellClick}
        aria-label="Notifications"
      >
        <FaBell />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div 
          className="notification-panel" 
          style={{
            display: 'block !important',
            position: 'absolute',
            top: '100%',
            right: '0',
            zIndex: 9999,
            background: 'red',
            border: '2px solid yellow',
            minWidth: '300px',
            minHeight: '200px'
          }}
        >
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
                    <p className="notification-message">{notification.message}</p>
                    {notification.title && (
                      <p className="notification-title">{notification.title}</p>
                    )}
                    <span className="notification-time">
                      {formatTimeAgo(notification.createdAt)}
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
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;

