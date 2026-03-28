import React from 'react';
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

  return (
    <div className={avatarClass}>
      {user?.profilePicture ? (
        <img 
          src={user.profilePicture} 
          alt={alt || user?.fullName || 'User avatar'}
          className="avatar-image"
          onError={handleImageError}
        />
      ) : null}
      
      {showFallback && (
        <div 
          className="avatar-fallback" 
          style={{ display: user?.profilePicture ? 'none' : 'flex' }}
        >
          {getFallbackText()}
        </div>
      )}
    </div>
  );
};

export default Avatar;
