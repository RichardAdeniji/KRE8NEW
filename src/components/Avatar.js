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
      console.log('Avatar: profilePicture from user:', user.profilePicture);
      // If it's already a full URL, use it as is
      if (user.profilePicture.startsWith('http')) {
        console.log('Avatar: Using full URL');
        return user.profilePicture;
      }
      // If it already starts with /api, prepend the base URL directly
      if (user.profilePicture.startsWith('/api')) {
        const baseUrl = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;
        const fullUrl = `${baseUrl}${user.profilePicture}`;
        console.log('Avatar: Using /api prefix, baseUrl:', baseUrl, 'fullUrl:', fullUrl);
        return fullUrl;
      }
      // Otherwise, build the full URL using the API helper
      const fullUrl = buildApiUrl(user.profilePicture);
      console.log('Avatar: Using buildApiUrl, fullUrl:', fullUrl);
      return fullUrl;
    }
    console.log('Avatar: No profilePicture found');
    return null;
  };

  const avatarUrl = getAvatarUrl();
  const hasAvatar = !!avatarUrl;
  
  console.log('Avatar: Rendering with', { hasAvatar, avatarUrl, user: user?.fullName });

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
