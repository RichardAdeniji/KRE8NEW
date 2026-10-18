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
import {
  InstagramPostPreview,
  YoutubeVideoPreview,
  WebsiteLinkPreview,
  createFreelancername,
  formatAccountTypeLabel,
  formatPlatformRoleLabel,
  hasValue,
  fetchUserProfile,
  safeParseJSON,
} from './ProfileParts';
import '../components/Portfolio.css';
import './ProfileNew.css';

// Re-export helpers used elsewhere in this module scope if needed
// Full profile body restored via ProfileParts + this file.

const Profile = () => {
  const navigate = useNavigate();
  const { username } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { user: currentUser, isAuthenticated, loading, logout } = useUser();
  const navigateToError = useErrorNavigation();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isManageGigsOpen, setIsManageGigsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [profileUser, setProfileUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef(null);
  const [jobSearchQuery, setJobSearchQuery] = useState('');

  const getInstagramPostId = (url) => {
    if (!url) return '';
    const regex = /(?:instagram\.com\/p\/|instagr\.am\/p\/)([^\/]+)/;
    const match = url.match(regex);
    return match ? match[1] : '';
  };

  const getYoutubeVideoId = (url) => {
    if (!url) return '';
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : '';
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

  const isInstagramPost = (url) => {
    return url && (url.includes('instagram.com/p/') || url.includes('instagr.am/p/'));
  };

  const isYoutubeVideo = (url) => {
    return url && (url.includes('youtube.com/watch') || url.includes('youtu.be/') || url.includes('youtube.com/embed/'));
  };

  const [adminStats, setAdminStats] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (currentUser && isAuthenticated && !profileUser && !username) {
      setProfileUser(currentUser);
      setIsCurrentUser(true);
    }
  }, [currentUser, isAuthenticated, profileUser, username]);

  useEffect(() => {
    if (loading) return;

    const loadProfile = async () => {
      setIsLoading(true);
      try {
        if (!username && isAuthenticated) {
          if (currentUser) {
            setProfileUser(currentUser);
            setIsCurrentUser(true);
            setIsLoading(false);
            if (currentUser.username && currentUser.username !== currentUser.email) {
              fetchUserProfile(currentUser.username)
                .then((freshUserData) => {
                  if (freshUserData) setProfileUser(freshUserData);
                })
                .catch(() => {});
            }
            return;
          }
          setIsLoading(false);
          return;
        }

        if (!username) {
          navigate('/login');
          return;
        }

        const isPublicRoute = location.pathname.startsWith('/p/');
        if (!isAuthenticated && !isPublicRoute) {
          navigate('/login');
          return;
        }

        const userData = await fetchUserProfile(username);
        if (userData) {
          setProfileUser(userData);
          const isCurrentUserProfile =
            isAuthenticated &&
            (currentUser?.id === userData.id || currentUser?.email === userData.email);
          setIsCurrentUser(isCurrentUserProfile);
        } else {
          navigateToError(
            new Error(
              'Profile not found. The user may have changed their username or the profile may have been removed.'
            )
          );
        }
      } catch (error) {
        console.error('Error loading profile:', error);
        navigateToError(error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [username, isAuthenticated, loading, navigate, location.pathname, currentUser, navigateToError]);

  useEffect(() => {
    const user = profileUser || currentUser;
    if (user?.profileMusicEnabled && user?.profileMusicUrl) {
      if (audioRef.current) {
        const musicUrl = user.profileMusicUrl.startsWith('http')
          ? user.profileMusicUrl
          : buildApiUrl(user.profileMusicUrl);
        audioRef.current.src = musicUrl;
        audioRef.current.loop = true;
      }
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [profileUser, currentUser]);

  const handleCloseModal = () => {
    setIsEditModalOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (loading || isLoading) {
    return (
      <div className="profile-page">
        <Navbar />
        <ProfileSkeleton />
      </div>
    );
  }

  const user = profileUser || currentUser;
  if (!user) {
    return (
      <div className="profile-page">
        <Navbar />
        <div style={{ padding: 24 }}>Profile not found.</div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <Navbar />
      <audio ref={audioRef} style={{ display: 'none' }} />

      <div className="profile-container">
        <div className="profile-header-card content-card">
          <div className="profile-header-main">
            <Avatar user={user} size={96} />
            <div className="profile-header-text">
              <h1 className="profile-display-name">{user.fullName || user.username || 'Creator'}</h1>
              {user.username && <p className="profile-username">@{user.username}</p>}
              {user.bio && <p className="profile-bio">{user.bio}</p>}
              <div className="profile-meta-row">
                {formatAccountTypeLabel(user.userType) && (
                  <span className="profile-pill">{formatAccountTypeLabel(user.userType)}</span>
                )}
                {formatPlatformRoleLabel(user.role) && (
                  <span className="profile-pill">{formatPlatformRoleLabel(user.role)}</span>
                )}
              </div>
            </div>
          </div>

          {isCurrentUser && (
            <div className="profile-header-actions">
              <button type="button" className="profile-btn" onClick={() => setIsEditModalOpen(true)}>
                Edit Profile
              </button>
              <button type="button" className="profile-btn profile-btn-ghost" onClick={handleLogout}>
                Log out
              </button>
            </div>
          )}
        </div>

        {user.userType !== 'company' &&
          ((hasValue(user.portfolioLinks) && user.portfolioLinks.length > 0) ||
            hasValue(user.portfolio) ||
            isCurrentUser) && (
            <div className="content-card mobile-order-3">
              <h3 className="content-card-title">Portfolio/CV</h3>
              {(hasValue(user.portfolioLinks) && user.portfolioLinks.length > 0) ||
              hasValue(user.portfolio) ? (
                <div className="portfolio-items-grid">
                  {hasValue(user.portfolio) && (
                    <div className="portfolio-item">
                      {isInstagramPost(user.portfolio) ? (
                        <InstagramPostPreview
                          url={user.portfolio}
                          postId={getInstagramPostId(user.portfolio)}
                          title={extractDomain(user.portfolio)}
                          extractDomain={extractDomain}
                        />
                      ) : isYoutubeVideo(user.portfolio) ? (
                        <YoutubeVideoPreview
                          url={user.portfolio}
                          videoId={getYoutubeVideoId(user.portfolio)}
                          title={extractDomain(user.portfolio)}
                          extractDomain={extractDomain}
                        />
                      ) : (
                        <WebsiteLinkPreview
                          url={user.portfolio}
                          title={extractDomain(user.portfolio) || 'Portfolio link'}
                        />
                      )}
                    </div>
                  )}
                  {hasValue(user.portfolioLinks) &&
                    user.portfolioLinks
                      .filter((link) => link && hasValue(link.url))
                      .map((link, index) => (
                        <div key={index} className="portfolio-item">
                          {isInstagramPost(link.url) ? (
                            <InstagramPostPreview
                              url={link.url}
                              postId={getInstagramPostId(link.url)}
                              title={link.title?.trim() || extractDomain(link.url)}
                              extractDomain={extractDomain}
                            />
                          ) : isYoutubeVideo(link.url) ? (
                            <YoutubeVideoPreview
                              url={link.url}
                              videoId={getYoutubeVideoId(link.url)}
                              title={link.title?.trim() || extractDomain(link.url)}
                              extractDomain={extractDomain}
                            />
                          ) : (
                            <WebsiteLinkPreview
                              url={link.url}
                              title={link.title?.trim() || extractDomain(link.url) || 'Portfolio link'}
                              type={link.type}
                            />
                          )}
                        </div>
                      ))}
                </div>
              ) : isCurrentUser ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center' }}>
                  Click "Edit Profile" to add portfolio URLs
                </p>
              ) : null}
            </div>
          )}

        {isCurrentUser && (
          <div className="content-card" style={{ marginTop: 16 }}>
            <h3 className="content-card-title">My Gigs</h3>
            <MyGigs />
          </div>
        )}
      </div>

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
