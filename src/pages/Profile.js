import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useErrorNavigation } from '../utils/errorHandler';
import { buildApiUrl } from '../utils/api';
import { buildSocialLink, socialDisplayLabel, hasAnySocial, normalizeUserFields } from '../utils/helpers';
import Navbar from '../components/Navbar';
import EditProfileModal from '../components/EditProfileModal';
import MyGigs from '../components/MyGigs';
import Avatar from '../components/Avatar';
import { ProfileSkeleton } from '../components/Skeleton';
import '../components/Portfolio.css';
import './ProfileNew.css';

function safeParseJSON(value, fallback = null) {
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
const createFreelancername = (name) => {
  if (!name) return '';
  return name.toLowerCase()
    .replace(/\s+/g, '')     // Remove all whitespace
    .replace(/[^a-z0-9]/g, ''); // Remove special characters
};

function formatAccountTypeLabel(userType) {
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

function formatPlatformRoleLabel(role) {
  if (!role || role === 'user') return '';
  if (role === 'admin') return 'Staff · Admin';
  if (role === 'moderator') return 'Moderator';
  return role.replace(/\b\w/g, (c) => c.toUpperCase());
}

// Helper to check if a value has meaningful content
const hasValue = (v) => {
  if (v == null) return false;
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return true;
};

// Function to fetch user profile from the backend API
const fetchUserProfile = async (username) => {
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
const InstagramPostPreview = ({ url, postId, title, extractDomain }) => {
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
const YoutubeVideoPreview = ({ url, videoId, title, extractDomain }) => {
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
const WebsiteLinkPreview = ({ url, title, type }) => {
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

const Profile = () => {
  const navigate = useNavigate();
  const { username } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { user: currentUser, isAuthenticated, loading, logout } = useUser();
  const navigateToError = useErrorNavigation();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isManageGigsOpen, setIsManageGigsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // profile, gigs
  const [profileUser, setProfileUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef(null);
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  
  // Helper function to extract Instagram post ID
  const getInstagramPostId = (url) => {
    if (!url) return '';
    const regex = /(?:instagram\.com\/p\/|instagr\.am\/p\/)([^\/]+)/;
    const match = url.match(regex);
    return match ? match[1] : '';
  };
  
  // Helper function to extract YouTube video ID
  const getYoutubeVideoId = (url) => {
    if (!url) return '';
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : '';
  };

  // Helper function to extract domain from URL
  const extractDomain = (url) => {
    if (!url) return '';
    try {
      const domain = new URL(url);
      return domain.hostname.replace('www.', '');
    } catch (e) {
      return url;
    }
  };
  
  // Helper function to detect if URL is Instagram post
  const isInstagramPost = (url) => {
    return url && (url.includes('instagram.com/p/') || url.includes('instagr.am/p/'));
  };
  
  // Helper function to detect if URL is YouTube video
  const isYoutubeVideo = (url) => {
    return url && (url.includes('youtube.com/watch') || url.includes('youtu.be/') || url.includes('youtube.com/embed/'));
  };
  
  // Admin state
  const [adminStats, setAdminStats] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Immediately set profileUser from currentUser when available for instant display
  useEffect(() => {
    console.log('Immediate sync useEffect triggered:', {
      hasCurrentUser: !!currentUser,
      currentUserEmail: currentUser?.email,
      isAuthenticated,
      hasProfileUser: !!profileUser,
      username,
      loading
    });
    
    if (currentUser && isAuthenticated && !profileUser && !username) {
      console.log('Immediately setting profileUser from currentUser for instant display');
      setProfileUser(currentUser);
      setIsCurrentUser(true);
    }
  }, [currentUser, isAuthenticated, profileUser, username]);

  // Determine if we're viewing the current user's profile or someone else's
  useEffect(() => {
    console.log('Profile useEffect triggered', { 
      username, 
      isAuthenticated, 
      hasCurrentUser: !!currentUser,
      currentUserEmail: currentUser?.email,
      loading
    });
    
    // Don't run profile loading logic while authentication is still loading
    if (loading) {
      console.log('Still loading authentication state, skipping profile load');
      return;
    }
    
    const loadProfile = async () => {
      setIsLoading(true);
      try {
        // If no username is provided and user is authenticated, show their own profile
        if (!username && isAuthenticated) {
          if (currentUser) {
            // Use currentUser data immediately for better UX
            console.log('Using currentUser data for profile display');
            setProfileUser(currentUser);
            setIsCurrentUser(true);
            setIsLoading(false);
            
            // Only fetch fresh data if we have a proper username, not email
            if (currentUser.username && currentUser.username !== currentUser.email) {
              console.log('Fetching fresh profile data using username:', currentUser.username);
              fetchUserProfile(currentUser.username)
                .then(freshUserData => {
                  if (freshUserData) {
                    setProfileUser(freshUserData);
                  }
                })
                .catch(error => {
                  console.log('Background refresh failed, using cached data:', error);
                });
            } else {
              console.log('No valid username available, skipping background refresh');
            }
            return;
          } else {
            // Wait for currentUser to be available
            console.log('User is authenticated but currentUser not yet available, waiting...');
            setIsLoading(false);
            return;
          }
        }
        
        // If no username and not authenticated, redirect to login
        if (!username) {
          navigate('/login');
          return;
        }
        
        // Allow public profile access via /p/:username route without authentication
        const isPublicRoute = location.pathname.startsWith('/p/');
        if (!isAuthenticated && !isPublicRoute) {
          navigate('/login');
          return;
        }
        
        // If we have a username, try to fetch that profile
        const userData = await fetchUserProfile(username);
        
        if (userData) {
          setProfileUser(userData);
          // Check if this is the current user's profile
          const isCurrentUserProfile = isAuthenticated && 
            (currentUser.id === userData.id || 
             currentUser.email === userData.email);
          setIsCurrentUser(isCurrentUserProfile);
        } else {
          // Navigate to error page instead of showing toast
          navigateToError(new Error('Profile not found. The user may have changed their username or the profile may have been removed.'));
        }
      } catch (error) {
        console.error('Error loading profile:', error);
        navigateToError(error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [username, isAuthenticated, loading, navigate]);

  // Handle profile music playback
  useEffect(() => {
    const user = profileUser || currentUser;
    if (user?.profileMusicEnabled && user?.profileMusicUrl) {
      if (audioRef.current) {
        const musicUrl = user.profileMusicUrl.startsWith('http') ? user.profileMusicUrl : buildApiUrl(user.profileMusicUrl);
        audioRef.current.src = musicUrl;
        audioRef.current.play().catch(error => {
          console.log('Auto-play blocked by browser:', error);
        });
        setIsMusicPlaying(true);
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsMusicPlaying(false);
      }
    }
  }, [profileUser, currentUser]);

  // Toggle music playback
  const toggleMusicPlayback = () => {
    if (!audioRef.current) return;
    if (isMusicPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(error => {
        console.log('Playback blocked:', error);
      });
    }
    setIsMusicPlaying(!isMusicPlaying);
  };

  // Force refresh when navigating to profile route
  useEffect(() => {
    if (location.pathname === '/profile' && isAuthenticated && currentUser && !profileUser) {
      console.log('Profile route detected with no profile data, setting from currentUser');
      setProfileUser(currentUser);
      setIsCurrentUser(true);
    }
  }, [location.pathname, isAuthenticated, currentUser, profileUser]);

  // Handle tab parameter from URL
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['profile', 'gigs'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Fetch admin data when admin tab is active
  useEffect(() => {
    if (activeTab === 'platform-management' && currentUser?.role === 'admin') {
      fetchAdminData();
    }
  }, [activeTab, currentUser]);

  const fetchAdminData = async () => {
    try {
      setAdminLoading(true);
      const token = localStorage.getItem('kre8_token');
      
      // Fetch admin stats
      const statsResponse = await fetch(buildApiUrl('/admin/stats'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setAdminStats(statsData.stats);
      }

      // Fetch all users
      const usersResponse = await fetch(buildApiUrl('/admin/users'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        setAdminUsers(usersData.users || []);
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setAdminLoading(false);
    }
  };

  // If no profile data is available or still loading
  console.log('Conditional rendering check:', {
    hasProfileUser: !!profileUser,
    hasCurrentUser: !!currentUser,
    isLoading,
    loading,
    shouldShowLoading: (!profileUser && !currentUser) || isLoading || loading
  });
  
  if ((!profileUser && !currentUser) || isLoading || loading) {
    if (!profileUser && !currentUser && !isLoading && !loading) {
      return (
        <div className="profile-page">
          <Navbar />
          <div className="not-found">
            <h2>Profile Not Found</h2>
            <p>The profile you're looking for doesn't exist or has been removed.</p>
            <Link to="/explore" className="btn-primary">Browse Freelancers</Link>
          </div>
        </div>
      );
    }
    
    // Show loading state
    return (
      <ProfileSkeleton />
    );
  }

  // Use the profile user data, fallback to currentUser if profileUser is not set yet
  // When viewing own profile, merge contact fields from currentUser since public API excludes them
  let rawUser = profileUser || currentUser;
  if (isCurrentUser && profileUser && currentUser) {
    // Merge contact fields from currentUser (full data) with profileUser (fetched data)
    rawUser = {
      ...profileUser,
      email: currentUser.email || profileUser.email,
      phoneNumber: currentUser.phoneNumber || profileUser.phoneNumber,
      companyWebsite: currentUser.companyWebsite || profileUser.companyWebsite
    };
  }
  const user = normalizeUserFields(rawUser);
  console.log('Final user data for rendering:', {
    userEmail: user?.email,
    userPhoneNumber: user?.phoneNumber,
    userCompanyWebsite: user?.companyWebsite,
    userName: user?.fullName,
    dataSource: profileUser ? 'profileUser' : 'currentUser',
    isCurrentUser,
    rawUserEmail: rawUser?.email,
    rawUserEmailAddress: rawUser?.emailAddress,
    rawUserPhone: rawUser?.phoneNumber,
    rawUserPhoneAlt: rawUser?.phone,
    rawUserWebsite: rawUser?.companyWebsite
  });

  const handleLogout = () => {
    logout();
    setTimeout(() => navigate('/'), 1000);
  };

  const handleEditProfile = () => {
    console.log('handleEditProfile called', { profileUser, isEditModalOpen });
    setIsEditModalOpen(true);
  };
  const handleCloseModal = () => {
    setIsEditModalOpen(false);
  };

  const handleShareProfile = async () => {
    if (!user?.username) {
      toast.error('Username not available for sharing');
      return;
    }
    
    const shareUrl = `${window.location.origin}/p/${user.username}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Profile link copied to clipboard!');
    } catch (error) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        toast.success('Profile link copied to clipboard!');
      } catch (err) {
        toast.error('Failed to copy profile link');
      }
      document.body.removeChild(textArea);
    }
  };

  return (
    <div className="profile-page-light">
      <Navbar />
      
      <div className="profile-main-wrapper">
        {/* Title Section */}
        <div className="profile-title-bar">
          <div>
            <h1 className="profile-page-title">
              {isCurrentUser ? 'Your' : `${user.fullName.split(' ')[0]}'s`} <span className="title-green">Profile</span>
            </h1>
            <p className="profile-page-subtitle">
              {isCurrentUser ? 'Manage your user presence' : 'View user profile'}
            </p>
          </div>
          <div className="profile-title-bar-actions">
            <button 
              className="share-profile-button" 
              onClick={handleShareProfile}
              type="button"
              title="Share Profile"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                <polyline points="16 6 12 2 8 6"/>
                <line x1="12" y1="2" x2="12" y2="15"/>
              </svg>
              Share
            </button>
            {isCurrentUser && activeTab === 'profile' ? (
              user.userType === 'company' ? (
                <>
                  <Link to="/create-gig" className="post-gig-btn">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M8 0a1 1 0 0 1 1 1v6h6a1 1 0 1 1 0 2H9v6a1 1 0 1 1-2 0V9H1a1 1 0 0 1 0-2h6V1a1 1 0 0 1 1-1z"/>
                    </svg>
                    Post a Job
                  </Link>
                  <button className="edit-profile-button" onClick={handleEditProfile}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10z"/>
                    </svg>
                    Edit Profile
                  </button>
                </>
              ) : (
                <button className="edit-profile-button" onClick={handleEditProfile}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10z"/>
                  </svg>
                  Edit Profile
                </button>
              )
            ) : !isCurrentUser ? (
              <a 
                href={`mailto:${user.email}`} 
                className="edit-profile-button" 
                style={{ 
                  backgroundColor: 'var(--color-primary)', 
                  color: 'white', 
                  border: 'none',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                Hire Me
              </a>
            ) : null}
          </div>
        </div>

        {/* Tab Navigation - Only show tabs for current user */}
        {false && isCurrentUser && (
          <div className="profile-tabs">
            <button 
              className={`tab-button ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Profile
            </button>
            {user.role === 'admin' && (
              <button 
                className={`tab-button ${activeTab === 'platform-management' ? 'active' : ''}`}
                onClick={() => setActiveTab('platform-management')}
              >
                Platform Management
              </button>
            )}
          </div>
        )}

        {/* Tab Content */}
        {!isCurrentUser || activeTab === 'profile' ? (
          /* Two Column Layout */
          <div className="profile-two-column">
            {/* Left Sidebar */}
            <div className="profile-sidebar">
            {/* Profile Card */}
            <div className="profile-user-card mobile-order-2">
              <div className="profile-avatar-circle">
                <Avatar user={user} size="xlarge" className="profile-avatar-component" />
              </div>
              
              <h2 className="profile-user-fullname">{user.fullName}</h2>
              <p className="profile-user-handle">@{user.username}</p>
              
              {/* Profile Music Player */}
              {user.profileMusicEnabled && user.profileMusicUrl && (
                <div className="profile-music-control" style={{ marginBottom: '1rem', display: 'none' }}>
                  <audio
                    ref={audioRef}
                    src={user.profileMusicUrl.startsWith('http') ? user.profileMusicUrl : buildApiUrl(user.profileMusicUrl)}
                    onPlay={() => setIsMusicPlaying(true)}
                    onPause={() => setIsMusicPlaying(false)}
                    onEnded={() => setIsMusicPlaying(false)}
                  />
                </div>
              )}

              {(user.userType || (user.role && user.role !== 'user')) ? (
                <div className="profile-role-badges" aria-label="Account type and roles">
                  {user.userType ? (
                    <span
                      className={`profile-badge profile-badge--account profile-badge--account-${String(user.userType).replace(/_/g, '-')}`}
                    >
                      {user.userType === 'professional' ? (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                            <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2z"/>
                          </svg>
                          {formatAccountTypeLabel(user.userType)}
                        </>
                      ) : user.userType === 'company' ? (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                          </svg>
                          {formatAccountTypeLabel(user.userType)}
                        </>
                      ) : (
                        formatAccountTypeLabel(user.userType)
                      )}
                    </span>
                  ) : null}
                  {user.role && user.role !== 'user' ? (
                    <span className={`profile-badge profile-badge--platform profile-badge--platform-${user.role}`}>
                      {formatPlatformRoleLabel(user.role)}
                    </span>
                  ) : null}
                </div>
              ) : null}
              {hasValue(user.userType === 'company' ? (user.company?.location || user.location) : user.location) && (
                <p className="profile-user-location">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 0a5 5 0 0 0-5 5c0 3.5 5 11 5 11s5-7.5 5-11a5 5 0 0 0-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>
                  </svg>
                  {user.userType === 'company' ? (user.company?.location || user.location) : user.location}
                </p>
              )}
            </div>

            {/* Contact Info Card */}
            {(isAuthenticated && (hasValue(user.email) || hasValue(user.phoneNumber) || hasValue(user.location))) || (!isAuthenticated && (hasValue(user.email) || hasValue(user.phoneNumber))) || isCurrentUser ? (
              <div className="profile-stats-card mobile-order-6">
                <h3 className="sidebar-card-title">Contact Info</h3>

                {/* Show email only to authenticated users */}
                {isAuthenticated && hasValue(user.email) ? (
                  <div className="stat-row">
                    <span className="stat-row-value" style={{fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-start'}}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V4zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1H2zm13 2.383l-4.758 2.855L15 11.114v-5.73zm-.034 6.878L9.271 8.82 8 9.583 6.728 8.82l-5.694 3.44A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.739zM1 11.114l4.758-2.876L1 5.383v5.73z"/>
                      </svg>
                      <a href={`mailto:${user.email}`}>{user.userType === 'company' ? 'Company Email' : user.email}</a>
                    </span>
                  </div>
                ) : !isAuthenticated && hasValue(user.email) ? (
                  <div className="stat-row">
                    <span className="stat-row-value" style={{fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-start'}}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V4zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1H2zm13 2.383l-4.758 2.855L15 11.114v-5.73zm-.034 6.878L9.271 8.82 8 9.583 6.728 8.82l-5.694 3.44A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.739zM1 11.114l4.758-2.876L1 5.383v5.73z"/>
                      </svg>
                      <button
                        onClick={() => navigate('/login')}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-primary)',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          textDecoration: 'underline',
                          padding: 0
                        }}
                      >
                        Log in to view email
                      </button>
                    </span>
                  </div>
                ) : null}

                {/* Show phone number only to authenticated users */}
                {isAuthenticated && hasValue(user.phoneNumber) ? (
                  <div className="stat-row">
                    <span className="stat-row-value" style={{fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-start'}}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M3.654 1.328a.678.678 0 0 0-1.015-.063L1.605 2.3c-.483.484-.661 1.169-.45 1.77a17.568 17.568 0 0 0 4.168 6.608 17.569 17.569 0 0 0 6.608 4.168c.601.211 1.286.033 1.77-.45l1.034-1.034a.678.678 0 0 0-.063-1.015l-2.307-1.794a.678.678 0 0 0-.58-.122l-2.19.547a1.745 1.745 0 0 1-1.657-.459L5.482 8.062a1.745 1.745 0 0 1-.46-1.657l.548-2.19a.678.678 0 0 0-.122-.58L3.654 1.328z"/>
                      </svg>
                      {user.phoneNumber}
                    </span>
                  </div>
                ) : !isAuthenticated && hasValue(user.phoneNumber) ? (
                  <div className="stat-row">
                    <span className="stat-row-value" style={{fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-start'}}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M3.654 1.328a.678.678 0 0 0-1.015-.063L1.605 2.3c-.483.484-.661 1.169-.45 1.77a17.568 17.568 0 0 0 4.168 6.608 17.569 17.569 0 0 0 6.608 4.168c.601.211 1.286.033 1.77-.45l1.034-1.034a.678.678 0 0 0-.063-1.015l-2.307-1.794a.678.678 0 0 0-.58-.122l-2.19.547a1.745 1.745 0 0 1-1.657-.459L5.482 8.062a1.745 1.745 0 0 1-.46-1.657l.548-2.19a.678.678 0 0 0-.122-.58L3.654 1.328z"/>
                      </svg>
                      <button
                        onClick={() => navigate('/login')}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-primary)',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          textDecoration: 'underline',
                          padding: 0
                        }}
                      >
                        Log in to view phone
                      </button>
                    </span>
                  </div>
                ) : null}

                {/* Show company website if available */}
                {hasValue(user.companyWebsite) && (
                  <div className="stat-row">
                    <span className="stat-row-value" style={{fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-start'}}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2zm2-1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H2z"/>
                        <path d="M7.002 11a1 1 0 1 1 2 0 1 1 0 0 1-2 0zM7.1 4.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 4.995z"/>
                      </svg>
                      <a href={user.companyWebsite.startsWith('http') ? user.companyWebsite : `https://${user.companyWebsite}`} target="_blank" rel="noopener noreferrer">
                        {user.companyWebsite}
                      </a>
                    </span>
                  </div>
                )}

                {/* Show message if no contact info - only for current user */}
                {!hasValue(user.email) && !hasValue(user.phoneNumber) && !hasValue(user.companyWebsite) && isCurrentUser && (
                  <div className="stat-row" style={{color: 'var(--text-muted)', fontStyle: 'italic'}}>
                    <span className="stat-row-value" style={{fontSize: '0.85rem'}}>
                      No contact information added
                    </span>
                  </div>
                )}
                {/* Only show location for non-company users (companies have it in company details) */}
                {user.userType !== 'company' && hasValue(user.location) && (
                  <div className="stat-row">
                    <span className="stat-row-value" style={{fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-start'}}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10zm0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"/>
                      </svg>
                      {user.location}
                    </span>
                  </div>
                )}
              </div>
            ) : null}

            {/* Connect Card */}
            {hasAnySocial(user) || isCurrentUser ? (
              <div className="profile-connect-card mobile-order-8">
                <h3 className="sidebar-card-title">Connect</h3>

                {user.instagram ? (
                  <a href={buildSocialLink('instagram', user.instagram)} target="_blank" rel="noopener noreferrer" className="connect-link">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" fill="url(#instagram-gradient)"/>
                      <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
                      <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
                      <defs>
                        <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                          <stop offset="0%" style={{stopColor: '#FD5949', stopOpacity: 1}} />
                          <stop offset="100%" style={{stopColor: '#F58529', stopOpacity: 1}} />
                        </linearGradient>
                      </defs>
                    </svg>
                    {socialDisplayLabel('instagram', user.instagram)}
                  </a>
                ) : isCurrentUser ? (
                  <div className="connect-link" style={{opacity: 0.5, cursor: 'default'}}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" fill="url(#instagram-gradient)"/>
                      <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
                      <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
                      <defs>
                        <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                          <stop offset="0%" style={{stopColor: '#FD5949', stopOpacity: 1}} />
                          <stop offset="100%" style={{stopColor: '#F58529', stopOpacity: 1}} />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span style={{color: 'var(--text-muted)'}}>Add Instagram</span>
                  </div>
                ) : null}

                {user.twitter ? (
                  <a href={buildSocialLink('twitter', user.twitter)} target="_blank" rel="noopener noreferrer" className="connect-link">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#000">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    {socialDisplayLabel('twitter', user.twitter)}
                  </a>
                ) : isCurrentUser ? (
                  <div className="connect-link" style={{opacity: 0.5, cursor: 'default'}}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#000">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    <span style={{color: 'var(--text-muted)'}}>Add X (Twitter)</span>
                  </div>
                ) : null}

                {user.tiktok ? (
                  <a href={buildSocialLink('tiktok', user.tiktok)} target="_blank" rel="noopener noreferrer" className="connect-link">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#000" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.1z"/>
                    </svg>
                    {socialDisplayLabel('tiktok', user.tiktok)}
                  </a>
                ) : isCurrentUser ? (
                  <div className="connect-link" style={{opacity: 0.5, cursor: 'default'}}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#000" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.1z"/>
                    </svg>
                    <span style={{color: 'var(--text-muted)'}}>Add TikTok</span>
                  </div>
                ) : null}

                {user.facebook ? (
                  <a href={buildSocialLink('facebook', user.facebook)} target="_blank" rel="noopener noreferrer" className="connect-link">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#1877F2">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    {socialDisplayLabel('facebook', user.facebook)}
                  </a>
                ) : isCurrentUser ? (
                  <div className="connect-link" style={{opacity: 0.5, cursor: 'default'}}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#1877F2">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    <span style={{color: 'var(--text-muted)'}}>Add Facebook</span>
                  </div>
                ) : null}

                {user.linkedin ? (
                  <a href={buildSocialLink('linkedin', user.linkedin)} target="_blank" rel="noopener noreferrer" className="connect-link">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#0A66C2">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                    {socialDisplayLabel('linkedin', user.linkedin)}
                  </a>
                ) : isCurrentUser ? (
                  <div className="connect-link" style={{opacity: 0.5, cursor: 'default'}}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#0A66C2">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                    <span style={{color: 'var(--text-muted)'}}>Add LinkedIn</span>
                  </div>
                ) : null}

                {!hasAnySocial(user) && isCurrentUser && (
                  <p style={{color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem', textAlign: 'center'}}>
                    Click "Edit Profile" to add social links
                  </p>
                )}
              </div>
            ) : null}

            {/* Logout Button - Only show for current user */}
            {isCurrentUser && (
              <div className="profile-logout-card mobile-order-9">
                <button 
                  onClick={handleLogout}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'transparent',
                    border: '1px solid var(--color-secondary)',
                    color: 'var(--color-secondary)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.backgroundColor = 'var(--color-secondary)';
                    e.target.style.color = 'white';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.backgroundColor = 'transparent';
                    e.target.style.color = 'var(--color-secondary)';
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Right Content */}
          <div className="profile-main-content">
            {/* About Me */}
            {hasValue(user.userType === 'company' ? (user.companyDescription || user.bio) : user.bio) || isCurrentUser ? (
              <div className="content-card mobile-order-2">
                <p className="about-me-text">
                  {user.userType === 'company'
                    ? (user.companyDescription || user.bio || (isCurrentUser ? `Tell us about your company and what makes you unique.` : ''))
                    : (user.bio || (isCurrentUser ? `Award-winning professional crafting digital experiences that matter. Passionate about ${user.primarySkill} and solving problems through ${user.secondarySkill}.` : ''))
                  }
                </p>
                {user.userType === 'company' && !user.companyDescription && !user.bio && isCurrentUser && (
                  <p style={{color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem', fontStyle: 'italic'}}>
                    Click "Edit Profile" to add your company description
                  </p>
                )}
                {user.userType !== 'company' && !user.bio && isCurrentUser && (
                  <p style={{color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem', fontStyle: 'italic'}}>
                    Click "Edit Profile" to add your custom bio
                  </p>
                )}
              </div>
            ) : null}

            {/* Company Details Section - Only for companies */}
            {user.userType === 'company' && (hasValue(user.company?.website) || hasValue(user.company?.industry) || hasValue(user.company?.companySize) || hasValue(user.company?.location) || isCurrentUser) && (
              <div className="content-card mobile-order-4">
                <h3 className="content-card-title">Company Details</h3>
                <div className="company-details-grid">
                  {hasValue(user.company?.website) && (
                    <div className="company-detail-item">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="2" y1="12" x2="22" y2="12"/>
                        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                      </svg>
                      <div>
                        <span className="company-detail-label">Website</span>
                        <a
                          href={user.company.website.startsWith('http') ? user.company.website : `https://${user.company.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="company-detail-value"
                        >
                          {user.company.website}
                        </a>
                      </div>
                    </div>
                  )}
                  {hasValue(user.company?.industry) && (
                    <div className="company-detail-item">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                      </svg>
                      <div>
                        <span className="company-detail-label">Industry</span>
                        <span className="company-detail-value">{user.company.industry}</span>
                      </div>
                    </div>
                  )}
                  {hasValue(user.company?.companySize) && (
                    <div className="company-detail-item">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                      </svg>
                      <div>
                        <span className="company-detail-label">Company Size</span>
                        <span className="company-detail-value">{user.company.companySize} employees</span>
                      </div>
                    </div>
                  )}
                  {hasValue(user.company?.location) && (
                    <div className="company-detail-item">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                        <circle cx="12" cy="10" r="3"/>
                      </svg>
                      <div>
                        <span className="company-detail-label">Location</span>
                        <span className="company-detail-value">{user.company.location}</span>
                      </div>
                    </div>
                  )}
                </div>
                {(!user.company?.website && !user.company?.industry && !user.company?.companySize && !user.company?.location) && isCurrentUser && (
                  <p style={{color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem', fontStyle: 'italic'}}>
                    Click "Edit Profile" to add company details
                  </p>
                )}
              </div>
            )}

            {/* Posted Jobs for Companies / Specialties & Skills for others */}
            {user.userType === 'company' ? (
              <div className="content-card mobile-order-3">
                <div className="jobs-header-with-search">
                  <h3 className="content-card-title">Posted Jobs</h3>
                  <div className="jobs-search-bar">
                    <input
                      type="text"
                      placeholder="Search jobs..."
                      value={jobSearchQuery}
                      onChange={(e) => setJobSearchQuery(e.target.value)}
                      className="jobs-search-input"
                    />
                  </div>
                </div>
                <MyGigs 
                  userId={user.id} 
                  isCurrentUser={isCurrentUser} 
                  showTitle={false} 
                  externalSearchQuery={jobSearchQuery}
                  onSearchChange={setJobSearchQuery}
                />
              </div>
            ) : (
              <div className="content-card mobile-order-3">
                <h3 className="content-card-title">Specialties & Skills</h3>
                
                <div className="skills-section">
                  <h4 className="skills-section-title">Skills</h4>
                  <div className="skills-tags">
                    <span className={`skill-tag purple ${user.role === 'admin' ? 'admin' : ''}`}>{user.primarySkill}</span>
                    <span className={`skill-tag purple ${user.role === 'admin' ? 'admin' : ''}`}>{user.secondarySkill}</span>
                  </div>
                </div>

                {(hasValue(user.additionalSkills) || isCurrentUser) && (
                  <div className="skills-section">
                    <h4 className="skills-section-title">Tools & Technologies/ Other Skills</h4>
                    <div className="skills-tags">
                      {hasValue(user.additionalSkills) ? (
                        user.additionalSkills.split(',').map((skill, index) => (
                          <span key={index} className={`skill-tag gray ${user.role === 'admin' ? 'admin' : ''}`}>{skill.trim()}</span>
                        ))
                      ) : isCurrentUser ? (
                        <span className={`skill-tag gray ${user.role === 'admin' ? 'admin' : ''}`} style={{opacity: 0.5}}>
                          Add more skills
                        </span>
                      ) : null}
                    </div>
                    {!user.additionalSkills && isCurrentUser && (
                      <p style={{color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.5rem'}}>
                        Click "Edit Profile" to add more skills
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Enhanced Portfolio - Only for non-company accounts */}
            {user.userType !== 'company' && ((hasValue(user.portfolioLinks) && user.portfolioLinks.length > 0) || hasValue(user.portfolio) || isCurrentUser) && (
              <div className="content-card mobile-order-5">
                <h3 className="content-card-title">Portfolio/CV</h3>

                {/* Portfolio Items Grid */}
                {(hasValue(user.portfolioLinks) && user.portfolioLinks.length > 0) || hasValue(user.portfolio) ? (
                  <div className="portfolio-items-grid">
                    {/* Legacy single portfolio link */}
                    {hasValue(user.portfolio) && (
                      <div className="portfolio-item">
                        {isInstagramPost(user.portfolio) ? (
                          <InstagramPostPreview url={user.portfolio} postId={getInstagramPostId(user.portfolio)} title={extractDomain(user.portfolio)} extractDomain={extractDomain} />
                        ) : isYoutubeVideo(user.portfolio) ? (
                          <YoutubeVideoPreview url={user.portfolio} videoId={getYoutubeVideoId(user.portfolio)} title={extractDomain(user.portfolio)} extractDomain={extractDomain} />
                        ) : (
                          <WebsiteLinkPreview url={user.portfolio} title={extractDomain(user.portfolio) || 'Portfolio link'} />
                        )}
                      </div>
                    )}

                    {/* Multiple portfolio links */}
                    {hasValue(user.portfolioLinks) && user.portfolioLinks
                      .filter((link) => link && link.url) // Skip items with no valid url
                      .map((link, index) => (
                        <div key={index} className="portfolio-item">
                          {isInstagramPost(link.url) ? (
                            <InstagramPostPreview url={link.url} postId={getInstagramPostId(link.url)} title={link.title?.trim() || extractDomain(link.url)} extractDomain={extractDomain} />
                          ) : isYoutubeVideo(link.url) ? (
                            <YoutubeVideoPreview url={link.url} videoId={getYoutubeVideoId(link.url)} title={link.title?.trim() || extractDomain(link.url)} extractDomain={extractDomain} />
                          ) : (
                            <WebsiteLinkPreview url={link.url} title={link.title?.trim() || extractDomain(link.url) || 'Portfolio link'} type={link.type} />
                          )}
                        </div>
                      ))}
                  </div>
                ) : isCurrentUser ? (
                  <>
                    <div className="portfolio-image-grid">
                      <div className="portfolio-image-item">
                        <div className="portfolio-image-placeholder">
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                            <circle cx="8.5" cy="8.5" r="1.5"/>
                            <polyline points="21 15 16 10 5 21"/>
                          </svg>
                          <p style={{color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '1rem'}}>
                            No portfolio items yet
                          </p>
                        </div>
                      </div>
                    </div>
                    {isCurrentUser && (
                      <p style={{color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem', textAlign: 'center'}}>
                        Click "Edit Profile" to add portfolio URLs
                      </p>
                    )}
                  </>
                ) : null}
              </div>
            )}
            
          </div>
        </div>
        ) : null}
        
        {/* Admin Tab */}
        {isCurrentUser && activeTab === 'platform-management' && (
          /* Admin Tab */
          <div className="tab-content">
            <div className="admin-container">
              <div className="admin-header">
                <h1>Admin Dashboard</h1>
                <p>Platform management tools</p>
              </div>
              <div className="admin-content">
                <p>Admin functionality coming soon...</p>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Edit Profile Modal - moved outside main container */}
      {isEditModalOpen && (profileUser || currentUser) && (
        <EditProfileModal
          isOpen={isEditModalOpen}
          onClose={handleCloseModal}
          user={profileUser || currentUser}
        />
      )}
    </div>
  );
};

export default Profile;
