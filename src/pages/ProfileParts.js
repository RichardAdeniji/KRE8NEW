import React from 'react';
import { buildApiUrl } from '../utils/api';

export function safeParseJSON(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (Array.isArray(value) || typeof value === 'object') return value;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

// Helper function to create a URL-friendly username
export const createFreelancername = (name) => {
  if (!name) return '';
  return name.toLowerCase()
    .replace(/\s+/g, '')     // Remove all whitespace
    .replace(/[^a-z0-9]/g, ''); // Remove special characters
};

export function formatAccountTypeLabel(userType) {
  if (!userType) return '';
  const labels = {
    freelancer: 'Freelancer',
    company: 'Company',
    professional: 'Professional',
    client: 'Client',
    admin: 'Admin',
    super_admin: 'Super Admin'
  };
  return labels[userType] ||
    String(userType).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatPlatformRoleLabel(role) {
  if (!role || role === 'user') return '';
  if (role === 'admin') return 'Staff · Admin';
  if (role === 'moderator') return 'Moderator';
  return role.replace(/\b\w/g, (c) => c.toUpperCase());
}

// Helper to check if a value has meaningful content
export const hasValue = (v) => {
  if (v == null) return false;
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return true;
};

// Function to fetch user profile from the backend API
export const fetchUserProfile = async (username) => {
  try {
    const token = localStorage.getItem('kre8_token');
    const headers = {
      'Content-Type': 'application/json'
    };
    
    // Include authentication token if available
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(buildApiUrl(`/users/${encodeURIComponent(username)}`), {
      headers
    });
    const data = await response.json();
    
    if (data.success && data.user) {
      return data.user;
    } else {
      console.error('Failed to fetch user profile:', data.message || 'Unknown error');
      return null;
    }
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
};

// Instagram Post Preview Component
export const InstagramPostPreview = ({ url, postId, title, extractDomain }) => {
  // Don't render if url is empty
  if (!url || !url.trim()) return null;

  // Ensure url has protocol
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;

  const handlePreviewClick = (e) => {
    e.preventDefault();
    // Open directly in Instagram instead of showing preview modal
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      onClick={handlePreviewClick}
      className="portfolio-item-link instagram-post-link"
      style={{ cursor: 'pointer' }}
    >
      <div className="instagram-post-preview">
        <img
          src={`https://instagram.com/p/${postId}/media/?size=l`}
          alt={title || 'Instagram post'}
          className="instagram-post-image"
          onError={(e) => {
            e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDI0IDI0IGZpbGw9Im5vbmUiPjxyZWN0IHg9IjIiIHk9IjIiIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgcng9IjUiIHJ5PSI1IiBmaWxsPSJ1cmwoI2luc3RhZ3JhbS1ncmFkaWVudCkiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSI0IiBzdHJva2U9IndoaXRlIiBzdHJva2VXaWR0aD0iMiIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjE4LjUiIGN5PSI1LjUiIHI9IjEuNSIgZmlsbD0id2hpdGUiLz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imluc3RhZ3JhbS1ncmFkaWVudCIgeDE9IjAlIiB5MT0iMTAwJSIgeDI9IjEwMCUiIHkyPSIwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3BDb2xvcjogI0ZENTk0OSwgc3RvcE9wYWNpdHk6IDEiIC8+PHN0b3Agb2Zmc2V0PSI1MCUiIHN0eWxlPSJzdG9wQ29sb3I6ICNENjI0OUYsIHN0b3BPYWNpdHk6IDEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcENvbG9yOiAjMjg1QUVCLCBzdG9wT3BhY2l0eTogMSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48L3N2Zz==';
          }}
        />
        <div className="instagram-post-overlay">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
            <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
            <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
          </svg>
        </div>
      </div>
      <div className="instagram-post-info">
        <span className="instagram-post-title">{title || extractDomain(href) || 'Instagram Post'}</span>
        <span className="instagram-post-handle">@instagram</span>
      </div>
    </div>
  );
};

// YouTube Video Preview Component
export const YoutubeVideoPreview = ({ url, videoId, title, extractDomain }) => {
  // Don't render if url is empty
  if (!url || !url.trim()) return null;

  // Ensure url has protocol
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="portfolio-item-link youtube-video-link"
    >
      <div className="youtube-video-preview">
        <div className="youtube-thumbnail">
          <img
            src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
            alt={title || 'YouTube video'}
            className="youtube-video-image"
            onError={(e) => {
              e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjE3MCIgdmlld0JveD0iMCAwIDI0IDI0IGZpbGw9Im5vbmUiPjxyZWN0IHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgZmlsbD0iI0ZGMDAwMCIvPjxwYXRoIGZpbGw9IndoaXRlIiBkPSJNOCA1djE0bDExLTd6Ii8+PC9zdmc+';
            }}
          />
          <div className="youtube-play-button">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="white">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
        </div>
        <div className="youtube-video-info">
          <span className="youtube-video-title">{title || extractDomain(href) || 'YouTube Video'}</span>
          <span className="youtube-video-duration">Click to watch</span>
        </div>
      </div>
    </a>
  );
};

// Website Link Preview Component
export const WebsiteLinkPreview = ({ url, title, type }) => {
  // Don't render if url is empty
  if (!url || !url.trim()) return null;

  // Ensure url has protocol
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;

  const getIcon = (type) => {
    switch (type) {
      case 'behance':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#1769FF">
            <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14h-8.027c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988h-6.466v-14.967h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zm-3.466-8.988h3.584c2.508 0 2.906-3-.312-3h-3.272v3zm3.391 3h-3.391v3.016h3.341c3.055 0 2.868-3.016.05-3.016z"/>
          </svg>
        );
      case 'dribbble':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#EA4C89">
            <path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308 2.3-1.555 3.936-4.02 4.395-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.025-8.04 6.4 1.73 1.358 3.92 2.166 6.29 2.166 1.42 0 2.77-.29 4-.814zm-11.62-2.58c.232-.4 3.045-5.055 8.332-6.765.135-.045.27-.084.405-.12-.26-.585-.54-1.167-.832-1.74C7.17 11.775 2.206 11.71 1.756 11.7l-.004.312c0 2.633.998 5.037 2.634 6.855zm-2.42-8.955c.46.008 4.683.026 9.477-1.248-1.698-3.018-3.53-5.558-3.8-5.928-2.868 1.35-5.01 3.99-5.676 7.17zM9.6 2.052c.282.38 2.145 2.914 3.822 5.96 3.645-1.365 5.19-3.44 5.374-3.702-1.81-1.61-4.19-2.586-6.795-2.586-.825 0-1.63.1-2.4.328zm10.335 3.483c-.218.29-1.935 2.493-5.724 4.04.24.49.47.985.68 1.486.08.18.15.36.22.53 3.41-.43 6.8.26 7.14.33-.02-2.42-.88-4.64-2.31-6.38z"/>
          </svg>
        );
      case 'github':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#333">
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
          </svg>
        );
      default:
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-3 3a5 5 0 0 0-1.41 1.41z"/>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l3-3a5 5 0 0 0 1.41-1.41z"/>
          </svg>
        );
    }
  };

  const extractDomain = (url) => {
    if (!url) return '';
    try {
      const domain = new URL(url);
      return domain.hostname.replace('www.', '');
    } catch (e) {
      return url;
    }
  };

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="portfolio-item-link website-link"
    >
      <div className="website-link-preview">
        <div className="website-link-icon">
          {getIcon(type)}
        </div>
        <div className="website-link-info">
          <span className="website-link-title">{title}</span>
          <span className="website-link-url">{extractDomain(href)}</span>
        </div>
      </div>
    </a>
  );
};
