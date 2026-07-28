import React from 'react';
import { API_URL, buildApiUrl } from '../utils/api';
import './Avatar.css';

const Avatar = ({ 
  user, 
  size = 'medium', 
  className = '', 
  showFallback = true,
  fallbackText,
  alt,
  onError
}) => {
  const sizeClasses = {
    small: 'avatar-small',
    medium: 'avatar-medium',
    large: 'avatar-large',
    xlarge: 'avatar-xlarge'
  };

  const avatarClass = `avatar ${sizeClasses[size] || sizeClasses.medium} ${className}`;

  // Generate fallback text from user's name or provided fallback text
  const getFallbackText = () => {
    if (fallbackText) return fallbackText;
    if (user?.fullName) return user.fullName.charAt(0).toUpperCase();
    if (user?.username) return user.username.charAt(0).toUpperCase();
    return '?';
  };

  const handleImageError = (e) => {
    // Hide the image and show fallback
    e.target.style.display = 'none';
    const fallbackDiv = e.target.nextSibling;
    if (fallbackDiv) {
      fallbackDiv.style.display = 'flex';
    }
    
    // Call custom error handler if provided
    if (onError) {
      onError(e);
    }
  };

  const getAvatarUrl = () => {
    if (user?.profilePicture) {
      // If it's already a full URL, use it as is
      if (user.profilePicture.startsWith('http')) {
        return user.profilePicture;
      }
      // If it starts with /uploads, prepend /api and base URL
      if (user.profilePicture.startsWith('/uploads')) {
        const baseUrl = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;
        return `${baseUrl}/api${user.profilePicture}`;
      }
      // If it already starts with /api/uploads, it's a complete path
      // Just prepend the base URL without /api
      if (user.profilePicture.startsWith('/api/uploads')) {
        const baseUrl = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;
        return `${baseUrl}${user.profilePicture}`;
      }
      // Otherwise, build the full URL using the API helper
      return buildApiUrl(user.profilePicture);
    }
    return null;
  };

  const avatarUrl = getAvatarUrl();
  const hasAvatar = !!avatarUrl;

  return (
    <div className={avatarClass}>
      {hasAvatar && (
        <img 
          src={avatarUrl}
          alt={alt || `${user?.fullName || 'User'} avatar`}
          className="avatar-image"
          onError={handleImageError}
          style={{ display: 'block' }}
        />
      )}
      {showFallback && (
        <div 
          className="avatar-fallback" 
          style={{ display: hasAvatar ? 'none' : 'flex' }}
        >
          {getFallbackText()}
        </div>
      )}
    </div>
  );
};

export default Avatar;
