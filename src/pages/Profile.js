import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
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
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import '../components/Portfolio.css';
import './ProfileNew.css';

const hasValue = (v) => {
  if (v == null) return false;
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return true;
};

const fetchUserProfile = async (username) => {
  try {
    const token = localStorage.getItem('kre8_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(buildApiUrl(`/users/${encodeURIComponent(username)}`), { headers });
    const data = await response.json();
    if (data.success && data.user) return data.user;
    return null;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
};

const Profile = () => {
  const navigate = useNavigate();
  const { username } = useParams();
  const location = useLocation();
  const { user: currentUser, isAuthenticated, loading, logout } = useUser();
  const navigateToError = useErrorNavigation();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [profileUser, setProfileUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCurrentUser, setIsCurrentUser] = useState(false);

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
                .then((fresh) => {
                  if (fresh) setProfileUser(fresh);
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
          const isOwn =
            isAuthenticated &&
            currentUser &&
            (currentUser.id === userData.id || currentUser.email === userData.email);
          setIsCurrentUser(!!isOwn);
        } else {
          navigateToError(
            new Error(
              'Profile not found. The user may have changed their username or the profile may have been removed.'
            )
          );
        }
      } catch (error) {
        console.error(error);
        navigateToError(error);
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, [username, isAuthenticated, loading, navigate, currentUser, location.pathname, navigateToError]);

  if (loading || isLoading) {
    return (
      <div className="profile-page-light">
        <Navbar />
        <ProfileSkeleton />
      </div>
    );
  }

  const rawUser = profileUser || currentUser;
  if (!rawUser) {
    return (
      <div className="profile-page-light">
        <Navbar />
        <div className="profile-main-wrapper" style={{ padding: '2rem' }}>
          <p>Profile not available.</p>
          <Link to="/home">Go home</Link>
        </div>
      </div>
    );
  }

  const user = normalizeUserFields(rawUser);
  const displayName = user.fullName || user.username || 'Creator';

  return (
    <div className="profile-page-light">
      <Navbar />
      <div className="profile-main-wrapper">
        <div className="profile-title-bar">
          <div>
            <h1 className="profile-page-title">
              {isCurrentUser ? 'Your' : `${(displayName || '').split(' ')[0]}'s`}{' '}
              <span className="title-green">Profile</span>
            </h1>
            <p className="profile-page-subtitle">
              {isCurrentUser ? 'Manage your user presence' : 'View user profile'}
            </p>
          </div>
          {isCurrentUser && (
            <div className="profile-title-bar-actions">
              <button className="edit-profile-button" type="button" onClick={() => setIsEditModalOpen(true)}>
                Edit Profile
              </button>
            </div>
          )}
        </div>

        <div className="profile-two-column">
          <div className="profile-sidebar">
            <div className="profile-user-card">
              <div className="profile-avatar-circle">
                <Avatar user={user} size="xlarge" className="profile-avatar-component" />
              </div>
              <h2 className="profile-user-fullname">{displayName}</h2>
              {user.username ? <p className="profile-user-handle">@{user.username}</p> : null}
              <ProfileRoleBadges profileUser={user} viewer={currentUser} />
              {hasValue(user.location) ? (
                <p className="profile-user-location">{user.location}</p>
              ) : null}
            </div>

            {isCurrentUser && (
              <div className="profile-logout-card">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'transparent',
                    border: '1px solid var(--color-secondary)',
                    color: 'var(--color-secondary)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          <div className="profile-main-content">
            {(hasValue(user.bio) || hasValue(user.companyDescription) || isCurrentUser) && (
              <div className="content-card">
                <p className="about-me-text">
                  {user.userType === 'company'
                    ? user.companyDescription || user.bio || (isCurrentUser ? 'Add a company description in Edit profile.' : '')
                    : user.bio || (isCurrentUser ? 'Add a bio in Edit profile.' : '')}
                </p>
              </div>
            )}

            {hasAnySocial(user) && (
              <div className="content-card">
                <h3 className="content-card-title">Connect</h3>
                <div className="profile-social-links">
                  {['instagram', 'twitter', 'tiktok', 'facebook', 'linkedin'].map((key) => {
                    const val = user[key];
                    if (!val) return null;
                    const href = buildSocialLink(key, val);
                    if (!href) return null;
                    return (
                      <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="connect-link">
                        {socialDisplayLabel(key, val)}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {user.userType === 'company' && isCurrentUser && (
              <div className="content-card">
                <h3 className="content-card-title">Posted Jobs</h3>
                <MyGigs userId={user.id} isCurrentUser={isCurrentUser} showTitle={false} />
              </div>
            )}

            {user.userType !== 'company' && (hasValue(user.primarySkill) || hasValue(user.secondarySkill)) && (
              <div className="content-card">
                <h3 className="content-card-title">Specialties & Skills</h3>
                <div className="skills-tags">
                  {user.primarySkill ? <span className="skill-tag purple">{user.primarySkill}</span> : null}
                  {user.secondarySkill ? <span className="skill-tag purple">{user.secondarySkill}</span> : null}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {isEditModalOpen && (
        <EditProfileModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          user={profileUser || currentUser}
        />
      )}
    </div>
  );
};

export default Profile;
