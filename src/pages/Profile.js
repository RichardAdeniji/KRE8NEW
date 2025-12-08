import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useErrorNavigation } from '../utils/errorHandler';
import { buildApiUrl } from '../utils/api';
import Navbar from '../components/Navbar';
import EditProfileModal from '../components/EditProfileModal';
import MyGigs from '../components/MyGigs';
import ApplicationsDashboard from '../components/ApplicationsDashboard';
import MyApplications from '../components/MyApplications';
import Messaging from '../components/Messaging';
import '../components/Portfolio.css';
import './ProfileNew.css';
import './Admin.css';


// Helper function to create a URL-friendly username
const createUsername = (name) => {
  if (!name) return '';
  return name.toLowerCase()
    .replace(/\s+/g, '')     // Remove all whitespace
    .replace(/[^a-z0-9]/g, ''); // Remove special characters
};

// Function to fetch user profile from the backend API
const fetchUserProfile = async (username) => {
  try {
    const response = await fetch(buildApiUrl(`/users/${encodeURIComponent(username)}`));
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

const Profile = () => {
  const navigate = useNavigate();
  const { username } = useParams();
  const [searchParams] = useSearchParams();
  const { user: currentUser, isAuthenticated, logout } = useUser();
  const navigateToError = useErrorNavigation();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isManageGigsOpen, setIsManageGigsOpen] = useState(false);
  const [isApplicationsOpen, setIsApplicationsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // profile, gigs, applications, messages
  const [profileUser, setProfileUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  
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
  
  // Admin state
  const [adminStats, setAdminStats] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Determine if we're viewing the current user's profile or someone else's
  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      try {
        // If no username is provided and user is authenticated, show their own profile
        if (!username && isAuthenticated) {
          setProfileUser(currentUser);
          setIsCurrentUser(true);
          setIsLoading(false);
          return;
        }
        
        // If no username and not authenticated, redirect to login
        if (!username) {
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
  }, [username, isAuthenticated, currentUser, navigate]);

  // Handle tab parameter from URL
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['profile', 'gigs', 'applications', 'messages'].includes(tabParam)) {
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

  // Show loading state
  if (isLoading) {
    return (
      <div className="profile-page">
        <Navbar />
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  // If no profile data is available
  if (!profileUser) {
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

  // Use the profile user data
  const user = profileUser;

  const handleLogout = () => {
    logout();
    toast.info('👋 Logged out successfully. See you soon!');
    setTimeout(() => navigate('/'), 1000);
  };

  const handleEditProfile = () => {
    setIsEditModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsEditModalOpen(false);
  };

  const handleMessageUser = async () => {
    if (!profileUser) return;
    
    try {
      const token = localStorage.getItem('kre8_token');
      
      // Create a conversation with the profile user
      const response = await fetch(buildApiUrl('/messages/conversations'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          participantIds: [profileUser.id] // Backend will add current user automatically
        })
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Conversation started with ${profileUser.fullName}`);
        // Navigate to the messages tab in profile
        navigate('/profile?tab=messages');
      } else {
        toast.error(data.message || 'Failed to start conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast.error('Network error. Please try again.');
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
              {isCurrentUser ? 'Manage your creator presence' : 'View creator profile'}
            </p>
          </div>
          {isCurrentUser && activeTab === 'profile' ? (
            <button className="edit-profile-button" onClick={handleEditProfile}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10z"/>
              </svg>
              Edit Profile
            </button>
          ) : !isCurrentUser ? (
            <button className="message-user-button" onClick={handleMessageUser}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4zm-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664h10z"/>
              </svg>
              Message
            </button>
          ) : null}
        </div>

        {/* Tab Navigation - Only show tabs for current user */}
        {isCurrentUser && (
          <div className="profile-tabs">
            <button 
              className={`tab-button ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Profile
            </button>
            <button 
              className={`tab-button ${activeTab === 'gigs' ? 'active' : ''}`}
              onClick={() => setActiveTab('gigs')}
            >
              My Gigs
            </button>
            <button 
              className={`tab-button ${activeTab === 'applications' ? 'active' : ''}`}
              onClick={() => setActiveTab('applications')}
            >
              {user.userType === 'entrepreneur' ? 'Applications Received' : 'My Applications'}
            </button>
            <button 
              className={`tab-button ${activeTab === 'messages' ? 'active' : ''}`}
              onClick={() => setActiveTab('messages')}
            >
              Messages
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
            <div className="profile-user-card">
              <div className="profile-avatar-circle">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <h2 className="profile-user-fullname">{user.fullName}</h2>
              <p className="profile-user-handle">@{user.username || user.fullName.toLowerCase().replace(/\s+/g, '_')}</p>
              <p className="profile-user-type" style={{display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', color: '#999', fontSize: '0.9rem', margin: '0.5rem 0'}}>
                {user.userType === 'entrepreneur' ? (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                    </svg>
                    Entrepreneur
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                    </svg>
                    Professional
                  </>
                )}
              </p>
              <p className="profile-user-location">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 0a5 5 0 0 0-5 5c0 3.5 5 11 5 11s5-7.5 5-11a5 5 0 0 0-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>
                </svg>
                {user.location || 'Lagos, Nigeria'}
              </p>
            </div>

            {/* Contact Info Card */}
            <div className="profile-stats-card">
              <h3 className="sidebar-card-title">Contact Info</h3>
              <div className="stat-row">
                <span className="stat-row-label">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V4zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1H2zm13 2.383l-4.758 2.855L15 11.114v-5.73zm-.034 6.878L9.271 8.82 8 9.583 6.728 8.82l-5.694 3.44A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.739zM1 11.114l4.758-2.876L1 5.383v5.73z"/>
                  </svg>
                  Email
                </span>
                <span className="stat-row-value" style={{fontSize: '0.85rem'}}>{user.email}</span>
              </div>
              <div className="stat-row">
                <span className="stat-row-label">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M3.654 1.328a.678.678 0 0 0-1.015-.063L1.605 2.3c-.483.484-.661 1.169-.45 1.77a17.568 17.568 0 0 0 4.168 6.608 17.569 17.569 0 0 0 6.608 4.168c.601.211 1.286.033 1.77-.45l1.034-1.034a.678.678 0 0 0-.063-1.015l-2.307-1.794a.678.678 0 0 0-.58-.122l-2.19.547a1.745 1.745 0 0 1-1.657-.459L5.482 8.062a1.745 1.745 0 0 1-.46-1.657l.548-2.19a.678.678 0 0 0-.122-.58L3.654 1.328z"/>
                  </svg>
                  Phone
                </span>
                <span className="stat-row-value" style={{fontSize: '0.85rem'}}>{user.phoneNumber}</span>
              </div>
              <div className="stat-row">
                <span className="stat-row-label">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10zm0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"/>
                  </svg>
                  Location
                </span>
                <span className="stat-row-value" style={{fontSize: '0.85rem'}}>{user.location || 'Lagos, Nigeria'}</span>
              </div>
            </div>

            {/* Connect Card */}
            <div className="profile-connect-card">
              <h3 className="sidebar-card-title">Connect</h3>
              {user.instagram ? (
                <a href={`https://instagram.com/${user.instagram}`} target="_blank" rel="noopener noreferrer" className="connect-link">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" fill="url(#instagram-gradient)"/>
                    <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
                    <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
                    <defs>
                      <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" style={{stopColor: '#FD5949', stopOpacity: 1}} />
                        <stop offset="50%" style={{stopColor: '#D6249F', stopOpacity: 1}} />
                        <stop offset="100%" style={{stopColor: '#285AEB', stopOpacity: 1}} />
                      </linearGradient>
                    </defs>
                  </svg>
                  @{user.instagram}
                </a>
              ) : (
                <div className="connect-link" style={{opacity: 0.5, cursor: 'default'}}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" fill="#666"/>
                    <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
                    <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
                  </svg>
                  <span style={{color: '#666'}}>Add Instagram</span>
                </div>
              )}
              
              {user.twitter ? (
                <a href={`https://twitter.com/${user.twitter}`} target="_blank" rel="noopener noreferrer" className="connect-link">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#1DA1F2">
                    <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>
                  </svg>
                  @{user.twitter}
                </a>
              ) : (
                <div className="connect-link" style={{opacity: 0.5, cursor: 'default'}}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#1DA1F2">
                    <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>
                  </svg>
                  <span style={{color: '#666'}}>Add Twitter</span>
                </div>
              )}
              
              {!user.instagram && !user.twitter && isCurrentUser && (
                <p style={{color: '#666', fontSize: '0.85rem', marginTop: '1rem', textAlign: 'center'}}>
                  Click "Edit Profile" to add social links
                </p>
              )}
            </div>
          </div>

          {/* Right Content */}
          <div className="profile-main-content">
            {/* About Me */}
            <div className="content-card">
              <h3 className="content-card-title">About Me</h3>
              <p className="about-me-text">
                {user.bio || `Award-winning ${user.userType === 'entrepreneur' ? 'entrepreneur' : 'professional'} crafting digital experiences that matter. Passionate about ${user.primarySkill} and solving problems through ${user.secondarySkill}.`}
              </p>
              {!user.bio && isCurrentUser && (
                <p style={{color: '#666', fontSize: '0.85rem', marginTop: '1rem', fontStyle: 'italic'}}>
                  Click "Edit Profile" to add your custom bio
                </p>
              )}
            </div>

            {/* Specialties & Skills */}
            <div className="content-card">
              <h3 className="content-card-title">
                {user.userType === 'entrepreneur' ? 'Looking For' : 'Specialties & Skills'}
              </h3>
              
              <div className="skills-section">
                <h4 className="skills-section-title">
                  Primary Skills
                </h4>
                <div className="skills-tags">
                  <span className={`skill-tag purple ${user.role === 'admin' ? 'admin' : ''}`}>{user.primarySkill}</span>
                  <span className={`skill-tag purple ${user.role === 'admin' ? 'admin' : ''}`}>{user.secondarySkill}</span>
                </div>
              </div>

              <div className="skills-section">
                <h4 className="skills-section-title">
                  {user.userType === 'entrepreneur' ? 'Additional Skills' : 'Tools & Technologies'}
                </h4>
                <div className="skills-tags">
                  {user.additionalSkills ? (
                    user.additionalSkills.split(',').map((skill, index) => (
                      <span key={index} className={`skill-tag gray ${user.role === 'admin' ? 'admin' : ''}`}>{skill.trim()}</span>
                    ))
                  ) : (
                    <span className={`skill-tag gray ${user.role === 'admin' ? 'admin' : ''}`} style={{opacity: 0.5}}>Add more skills</span>
                  )}
                </div>
                {!user.additionalSkills && isCurrentUser && (
                  <p style={{color: '#666', fontSize: '0.85rem', marginTop: '0.5rem'}}>
                    Click "Edit Profile" to add more skills
                  </p>
                )}
              </div>
            </div>

            {/* Enhanced Portfolio */}
            <div className="content-card">
              <h3 className="content-card-title">
                {user.userType === 'entrepreneur' ? 'Projects' : 'Portfolio'}
              </h3>
              
              {/* Instagram Integration */}
              {user.instagram && (
                <div className="social-portfolio-section">
                  <h4 className="social-platform-title">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="url(#instagram-gradient)">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                      <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
                      <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
                    </svg>
                    Instagram
                  </h4>
                  <div className="instagram-preview">
                    <a 
                      href={`https://instagram.com/${user.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="instagram-link"
                    >
                      <div className="instagram-avatar">
                        <img 
                          src={`https://www.instagram.com/${user.instagram}/media/`}
                          alt={`${user.instagram} profile`}
                          onError={(e) => {
                            e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+PHJlY3QgY3g9IjIiIGN5PSIyIiB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHJ4PSI1IiByeT0iNSIgZmlsbD0idXJsKCNpbnN0YWdyYW0tZ3JhZGllbnQpIi8+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iNCIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlV2lkdGg9IjIiIGZpbGw9Im5vbmUiLz48Y2lyY2xlIGN4PSIxOC41IiBjeT0iNS41IiByPSIxLjUiIGZpbGw9IndoaXRlIi8+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJpbnN0YWdyYW0tZ3JhZGllbnQiIHgxPSIwJSIgeTE9IjEwMCUiIHgyPSIxMDAlIiB5Mj0iMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wQ29sb3I6ICNGRDU5NDksIHN0b3BPYWNpdHk6IDEiIC8+PHN0b3Agb2Zmc2V0PSI1MCUiIHN0eWxlPSJzdG9wQ29sb3I6ICNENjI0OUYsIHN0b3BPYWNpdHk6IDEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcENvbG9yOiAjMjg1QUVCLCBzdG9wT3BhY2l0eTogMSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48L3N2Zz==';
                          }}
                        />
                        <div className="instagram-info">
                          <span className="instagram-handle">@{user.instagram}</span>
                          <span className="instagram-followers">View on Instagram</span>
                        </div>
                      </div>
                    </a>
                  </div>
                </div>
              )}

              {/* YouTube Integration */}
              {user.youtube && (
                <div className="social-portfolio-section">
                  <h4 className="social-platform-title">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#FF0000">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                    YouTube
                  </h4>
                  <div className="youtube-preview">
                    <a 
                      href={user.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="youtube-link"
                    >
                      <div className="youtube-thumbnail">
                        <img 
                          src={`https://img.youtube.com/vi/${getYoutubeVideoId(user.youtube)}/hqdefault.jpg`}
                          alt="YouTube channel thumbnail"
                          onError={(e) => {
                            e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+PHBhdGggZmlsbD0iI0ZGMDAwMCIgZD0iTTIzLjQ5OCA2LjE4NmEzLjAxNiAzLjAxNiAwIDAgMC0yLjEyMi0yLjEzNkMxOS41MDUgMy41NDUgMTIgMy41NDUgMTIgMy41NDVzLTcuNTA1IDAtOS4zNzcuNTA1QTMuMDE3IDMuMDE3IDAgMCAwIC41MDIgNi4xODZDMCA4LjA3IDAgMTIgMCAxMnMwIDMuOTMuNTAyIDUuODE0YTMuMDE2IDMuMDE2IDAgMCAwIDIuMTIyIDIuMTM2YzEuODcxLjUwNSA5LjM3Ni41MDUgOS4zNzYuNTA1czcuNTA1IDAgOS4zNzctLjUwNWEzLjAxNSAzLjAxNSAwIDAgMCAyLjEyMi0yLjEzNkMyNCAxNS45MyAyNCAxMiAyNCAxMnMwLTMuOTMtLjUwMi01LjgxNHpNOS41NDUgMTUuNTY4VjguNDMyTDE1LjgxOCAxMmwtNi4yNzMgMy41Njh6Ii8+PC9zdmc+';
                          }}
                        />
                        <div className="youtube-play-button">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                            <path d="M8 5v14l11-7z"/>
                          </svg>
                        </div>
                      </div>
                      <div className="youtube-info">
                        <span className="youtube-title">View YouTube Channel</span>
                        <span className="youtube-subscribers">Latest videos</span>
                      </div>
                    </a>
                  </div>
                </div>
              )}

              {/* Multiple Portfolio Links */}
              {(user.portfolioLinks && user.portfolioLinks.length > 0) || user.portfolio ? (
                <div className="portfolio-links-section">
                  <h4 className="social-platform-title">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#00ff88">
                      <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
                    </svg>
                    Portfolio Links
                  </h4>
                  <div className="portfolio-links-grid">
                    {/* Legacy single portfolio link */}
                    {user.portfolio && (
                      <a 
                        href={user.portfolio}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="portfolio-link-card"
                      >
                        <div className="portfolio-link-icon">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                          </svg>
                        </div>
                        <div className="portfolio-link-info">
                          <span className="portfolio-link-title">Portfolio</span>
                          <span className="portfolio-link-url">{extractDomain(user.portfolio)}</span>
                        </div>
                      </a>
                    )}
                    
                    {/* Multiple portfolio links */}
                    {user.portfolioLinks && user.portfolioLinks.map((link, index) => (
                      <a 
                        key={index}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="portfolio-link-card"
                      >
                        <div className="portfolio-link-icon">
                          {link.type === 'website' && (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                            </svg>
                          )}
                          {link.type === 'behance' && (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="#1769FF">
                              <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14h-8.027c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988h-6.466v-14.967h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zm-3.466-8.988h3.584c2.508 0 2.906-3-.312-3h-3.272v3zm3.391 3h-3.391v3.016h3.341c3.055 0 2.868-3.016.05-3.016z"/>
                            </svg>
                          )}
                          {link.type === 'dribbble' && (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="#EA4C89">
                              <path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308 2.3-1.555 3.936-4.02 4.395-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.025-8.04 6.4 1.73 1.358 3.92 2.166 6.29 2.166 1.42 0 2.77-.29 4-.814zm-11.62-2.58c.232-.4 3.045-5.055 8.332-6.765.135-.045.27-.084.405-.12-.26-.585-.54-1.167-.832-1.74C7.17 11.775 2.206 11.71 1.756 11.7l-.004.312c0 2.633.998 5.037 2.634 6.855zm-2.42-8.955c.46.008 4.683.026 9.477-1.248-1.698-3.018-3.53-5.558-3.8-5.928-2.868 1.35-5.01 3.99-5.676 7.17zM9.6 2.052c.282.38 2.145 2.914 3.822 6 3.645-1.365 5.19-3.44 5.373-3.702-1.81-1.61-4.19-2.586-6.795-2.586-.825 0-1.63.1-2.4.285zm10.335 3.483c-.218.29-1.935 2.493-5.724 4.04.24.49.47.985.68 1.486.08.18.15.36.22.53 3.41-.43 6.8.26 7.14.33-.02-2.42-.88-4.64-2.31-6.38z"/>
                            </svg>
                          )}
                          {link.type === 'github' && (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="#333">
                              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                            </svg>
                          )}
                          {!['website', 'behance', 'dribbble', 'github'].includes(link.type) && (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                            </svg>
                          )}
                        </div>
                        <div className="portfolio-link-info">
                          <span className="portfolio-link-title">{link.title || 'Portfolio Item'}</span>
                          <span className="portfolio-link-url">{extractDomain(link.url)}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="portfolio-image-grid">
                    <div className="portfolio-image-item">
                      <div className="portfolio-image-placeholder">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                        <p style={{color: '#666', fontSize: '0.9rem', marginTop: '1rem'}}>
                          {user.userType === 'entrepreneur' 
                            ? 'No projects yet' 
                            : 'No portfolio items yet'}
                        </p>
                      </div>
                    </div>
                  </div>
                  {isCurrentUser && (
                    <p style={{color: '#666', fontSize: '0.85rem', marginTop: '1rem', textAlign: 'center'}}>
                      Click "Edit Profile" to add {user.userType === 'entrepreneur' ? 'projects' : 'portfolio'} URLs
                    </p>
                  )}
                </>
              )}
            </div>
            
            {/* Logout Button - Only show for current user */}
            {isCurrentUser && (
              <div style={{marginTop: '2rem', textAlign: 'right'}}>
                <button 
                  onClick={handleLogout}
                  style={{
                    padding: '0.5rem 1.5rem',
                    backgroundColor: 'transparent',
                    border: '1px solid #ff4d4d',
                    color: '#ff4d4d',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease',
                    fontSize: '0.9rem',
                    fontWeight: 500
                  }}
                  onMouseOver={(e) => {
                    e.target.style.backgroundColor = '#fff0f0';
                    e.target.style.transform = 'translateY(-1px)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.backgroundColor = 'transparent';
                    e.target.style.transform = 'translateY(0)';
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
        </div>
        ) : isCurrentUser && activeTab === 'gigs' ? (
          /* My Gigs Tab */
          <div className="tab-content">
            <MyGigs userId={profileUser?.id || currentUser?.id} isCurrentUser={isCurrentUser} />
          </div>
        ) : isCurrentUser && activeTab === 'applications' ? (
          /* Applications Tab */
          <div className="tab-content">
            {user.userType === 'entrepreneur' ? (
              <ApplicationsDashboard userId={profileUser?.id || currentUser?.id} />
            ) : (
              <MyApplications userId={profileUser?.id || currentUser?.id} />
            )}
          </div>
        ) : isCurrentUser && activeTab === 'messages' ? (
          /* Messages Tab */
          <div className="tab-content">
            <Messaging userId={profileUser?.id || currentUser?.id} />
          </div>
        ) : isCurrentUser && activeTab === 'platform-management' && user.role === 'admin' ? (
          /* Platform Management Tab - Admin Interface */
          <div className="tab-content">
            <div className="admin-container">
              {/* Admin Header */}
              <div className="admin-header">
                <div className="admin-title-section">
                  <div className="admin-title-with-icon">
                    <div className="admin-shield-icon">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                        <path d="M9 12l2 2 4-4"/>
                      </svg>
                    </div>
                    <h1 className="admin-title">
                      Admin <span className="title-green">Dashboard</span>
                    </h1>
                  </div>
                  <p className="admin-subtitle">
                    Manage your KRE8 platform
                  </p>
                </div>
              </div>

              {/* Statistics Cards */}
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <div className="stat-icon users">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                      <circle cx="9" cy="7" r="4"/>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                    </svg>
                  </div>
                  <div className="stat-content">
                    <div className="stat-number">{adminStats?.totalUsers || 0}</div>
                    <div className="stat-label">Total Users</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="stat-icon gigs">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                    </svg>
                  </div>
                  <div className="stat-content">
                    <div className="stat-number">{adminStats?.totalGigs || 0}</div>
                    <div className="stat-label">Total Gigs</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="stat-icon open-gigs">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/>
                    </svg>
                  </div>
                  <div className="stat-content">
                    <div className="stat-number">{adminStats?.openGigs || 0}</div>
                    <div className="stat-label">Open Gigs</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="stat-icon applications">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14,2 14,8 20,8"/>
                      <line x1="16" y1="13" x2="8" y2="13"/>
                      <line x1="16" y1="17" x2="8" y2="17"/>
                      <polyline points="10,9 9,9 8,9"/>
                    </svg>
                  </div>
                  <div className="stat-content">
                    <div className="stat-number">{adminStats?.applications || 0}</div>
                    <div className="stat-label">Applications</div>
                  </div>
                </div>
              </div>


              {/* Admin Content */}
              <div className="admin-content">
                {adminLoading ? (
                  <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading admin panel...</p>
                  </div>
                ) : (
                  <div className="admin-section">
                    <div className="section-header">
                      <h2 className="section-title">All Users</h2>
                        <div className="search-container">
                          <div className="search-box">
                            <span className="search-icon">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="8"/>
                                <path d="M21 21l-4.35-4.35"/>
                              </svg>
                            </span>
                            <input 
                              type="text" 
                              placeholder="Search users..." 
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                            />
                          </div>
                        </div>
                    </div>
                    <div className="users-list">
                      {adminUsers
                        .filter(user => 
                          searchQuery === '' || 
                          user.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          user.username?.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map((user) => (
                          <div key={user.id} className="user-card">
                            <div className="user-avatar">
                              {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <div className="user-info">
                              <div className="user-name">{user.fullName || 'Unknown User'}</div>
                              <div className="user-email">{user.email}</div>
                            </div>
                            <div className="user-actions">
                              <span className={`user-role ${user.role || 'user'}`}>
                                {user.role || 'user'}
                              </span>
                              <button className="action-btn" title="Send message">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                                  <polyline points="22,6 12,13 2,6"/>
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      {adminUsers.length === 0 && !adminLoading && (
                        <div className="no-users">
                          <p>No users found</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Edit Profile Modal */}
      {isCurrentUser && (
        <EditProfileModal 
          isOpen={isEditModalOpen} 
          onClose={handleCloseModal} 
          user={user} 
        />
      )}

      {/* Manage Gigs Modal */}
      {isCurrentUser && isManageGigsOpen && (
        <div className="manage-gigs-modal-overlay" onClick={() => setIsManageGigsOpen(false)}>
          <div className="manage-gigs-modal" onClick={(e) => e.stopPropagation()}>
            <div className="manage-gigs-modal-header">
              <h2>Manage Your Gigs</h2>
              <button 
                className="close-modal-btn" 
                onClick={() => setIsManageGigsOpen(false)}
                aria-label="Close"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div className="manage-gigs-modal-content">
              <MyGigs userId={profileUser?.id || currentUser?.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
