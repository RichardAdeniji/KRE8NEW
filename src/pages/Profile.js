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
import ProfileRoleBadges from '../components/ProfileRoleBadges';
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
  const { user: currentUser, isAuthenticated, loading } = useUser();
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
        <div className="profile-container" style={{ padding: '2rem' }}>
          <p>Profile not available.</p>
          <Link to="/home">Go home</Link>
        </div>
      </div>
    );
  }

  const displayName = user.fullName || user.username || 'Creator';
  const socials = normalizeUserFields(user);

  return (
    <div className="profile-page">
      <Navbar />
      <div className="profile-container">
        <div className="profile-header-card">
          <div className="profile-header-main">
            <Avatar
              src={user.profilePicture}
              name={displayName}
              size={96}
            />
            <div className="profile-header-copy">
              <h1 className="profile-user-name">{displayName}</h1>
              {user.username ? (
                <p className="profile-username">@{user.username}</p>
              ) : null}
              <ProfileRoleBadges profileUser={user} viewer={currentUser} />
              {hasValue(user.location) ? (
                <p className="profile-user-location">{user.location}</p>
              ) : null}
              {isCurrentUser ? (
                <div className="profile-header-actions">
                  <button
                    type="button"
                    className="profile-edit-btn"
                    onClick={() => setIsEditModalOpen(true)}
                  >
                    Edit profile
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {(hasValue(user.bio) || hasValue(user.companyDescription) || isCurrentUser) && (
          <section className="profile-section">
            <h2>About</h2>
            <p className="profile-bio">
              {user.userType === 'company'
                ? user.companyDescription || user.bio || (isCurrentUser ? 'Add a company description in Edit profile.' : '')
                : user.bio || (isCurrentUser ? 'Add a bio in Edit profile.' : '')}
            </p>
          </section>
        )}

        {hasAnySocial(socials) && (
          <section className="profile-section">
            <h2>Social</h2>
            <div className="profile-social-links">
              {Object.entries(socials || {}).map(([key, val]) => {
                if (!val) return null;
                const href = buildSocialLink(key, val);
                if (!href) return null;
                return (
                  <a key={key} href={href} target="_blank" rel="noopener noreferrer">
                    {socialDisplayLabel(key)}
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {isCurrentUser && (
          <section className="profile-section">
            <h2>Your gigs</h2>
            <MyGigs />
          </section>
        )}
      </div>

      {isEditModalOpen && (
        <EditProfileModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          user={user}
          onSave={(updated) => {
            if (updated) setProfileUser(updated);
            setIsEditModalOpen(false);
            toast.success('Profile updated');
          }}
        />
      )}
    </div>
  );
};

export default Profile;
