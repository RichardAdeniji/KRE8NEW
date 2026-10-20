import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useErrorNavigation } from '../utils/errorHandler';
import { buildApiUrl } from '../utils/api';
import { loginPath } from '../utils/authRedirect';
import { formatDropPrice } from '../utils/money';
import { canAccessDrops } from '../utils/staff';
import { fetchMyDrops, fetchDrops, fetchLibrary } from '../utils/dropsApi';
import Navbar from '../components/Navbar';
import EditProfileModal from '../components/EditProfileModal';
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import './ProfileCreator.css';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

async function fetchUserProfile(username) {
  try {
    const token = localStorage.getItem('kre8_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(buildApiUrl(`/users/${encodeURIComponent(username)}`), { headers });
    const data = await res.json();
    if (data.success && data.user) return data.user;
    return null;
  } catch (e) {
    console.error(e);
    return null;
  }
}

function DropCell({ drop }) {
  const href = `/drops/${drop.slug || drop.id}`;
  const free = drop.isFree === true || !(Number(drop.price) > 0);
  const cover = drop.coverImage || '';
  const isVid = /\.(mp4|webm|mov)(\?|$)/i.test(cover);

  const inner = cover ? (
    isVid ? (
      <video src={cover} muted playsInline preload="metadata" />
    ) : (
      <img src={cover} alt="" loading="lazy" />
    )
  ) : (
    <div className="ig-cell-empty">{drop.title || 'Drop'}</div>
  );

  // Free: stay on profile grid feel — still open detail for manage; paid goes to buy page
  return (
    <Link to={href} className="ig-cell" title={drop.title}>
      {inner}
      <span className={`ig-cell-badge${free ? ' ig-cell-badge--free' : ''}`}>
        {free ? 'Free' : formatDropPrice(drop.price)}
      </span>
    </Link>
  );
}

const Profile = () => {
  const navigate = useNavigate();
  const { username } = useParams();
  const location = useLocation();
  const { user: currentUser, isAuthenticated, loading, logout } = useUser();
  const navigateToError = useErrorNavigation();

  const [profileUser, setProfileUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [tab, setTab] = useState('drops');
  const [drops, setDrops] = useState([]);
  const [dropsLoading, setDropsLoading] = useState(false);
  const [libraryItems, setLibraryItems] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const dropsAccess = canAccessDrops(currentUser);

  useEffect(() => {
    if (loading) return;

    const load = async () => {
      setIsLoading(true);
      try {
        if (!username && isAuthenticated && currentUser) {
          setProfileUser(currentUser);
          setIsCurrentUser(true);
          setIsLoading(false);
          if (currentUser.username && currentUser.username !== currentUser.email) {
            const fresh = await fetchUserProfile(currentUser.username);
            if (fresh) setProfileUser(fresh);
          }
          return;
        }

        if (!username) {
          navigate(loginPath('/profile'));
          return;
        }

        const isPublicRoute = location.pathname.startsWith('/p/');
        if (!isAuthenticated && !isPublicRoute) {
          navigate(loginPath(`/profile/${username}`));
          return;
        }

        const userData = await fetchUserProfile(username);
        if (!userData) {
          navigateToError(new Error('Profile not found.'));
          return;
        }
        setProfileUser(userData);
        const mine =
          isAuthenticated &&
          currentUser &&
          (currentUser.id === userData.id || currentUser.email === userData.email);
        setIsCurrentUser(!!mine);
      } catch (err) {
        navigateToError(err);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [username, isAuthenticated, loading, currentUser, navigate, location.pathname, navigateToError]);

  const loadDrops = useCallback(async () => {
    if (!profileUser) return;
    setDropsLoading(true);
    try {
      if (isCurrentUser && dropsAccess) {
        const data = await fetchMyDrops({ page: 1, limit: 60 });
        const list = (data.drops || []).filter((d) => d.status !== 'removed' && d.status !== 'draft');
        setDrops(list);
      } else if (dropsAccess) {
        const data = await fetchDrops({ page: 1, limit: 50 });
        const list = (data.drops || []).filter(
          (d) => d.creatorId === profileUser.id || d.creator?.id === profileUser.id
        );
        setDrops(list);
      } else {
        setDrops([]);
      }
    } catch (e) {
      console.error(e);
      setDrops([]);
    } finally {
      setDropsLoading(false);
    }
  }, [profileUser, isCurrentUser, dropsAccess]);

  useEffect(() => {
    if (profileUser && tab === 'drops') loadDrops();
  }, [profileUser, tab, loadDrops]);

  useEffect(() => {
    if (!isCurrentUser || tab !== 'library' || !dropsAccess) return;
    let cancelled = false;
    setLibraryLoading(true);
    fetchLibrary({ page: 1, limit: 40 })
      .then((data) => {
        if (cancelled) return;
        const items = data.entitlements || data.items || data.library || [];
        setLibraryItems(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (!cancelled) setLibraryItems([]);
      })
      .finally(() => {
        if (!cancelled) setLibraryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isCurrentUser, tab, dropsAccess]);

  const handleShare = async () => {
    const handle = profileUser?.username || profileUser?.id;
    const url = `${window.location.origin}/p/${handle}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: profileUser?.fullName || 'KRE8', url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Profile link copied');
      }
    } catch {
      /* cancelled */
    }
  };

  if (loading || isLoading) {
    return (
      <div className="ig-profile">
        <Navbar />
        <div className="ig-loading">Loading profile…</div>
      </div>
    );
  }

  if (!profileUser) return null;

  const handle = profileUser.username || profileUser.email?.split('@')[0] || 'user';
  const displayName = profileUser.fullName || handle;
  const liveCount = drops.filter((d) => d.status === 'live' || d.onSale).length || drops.length;

  return (
    <div className="ig-profile">
      <Helmet>
        <title>{displayName} · KRE8</title>
      </Helmet>
      <Navbar />

      <div className="ig-profile-shell">
        <header className="ig-header">
          <div className="ig-avatar-wrap">
            {profileUser.profilePicture ? (
              <img src={profileUser.profilePicture} alt="" />
            ) : (
              <div className="ig-avatar-fallback">{initials(displayName)}</div>
            )}
          </div>

          <div className="ig-meta">
            <div className="ig-row-top">
              <h1 className="ig-username">@{handle}</h1>
              <div className="ig-actions">
                {isCurrentUser ? (
                  <>
                    <button type="button" className="ig-btn" onClick={() => setIsEditOpen(true)}>
                      Edit profile
                    </button>
                    {dropsAccess && (
                      <Link to="/drops/create" className="ig-btn ig-btn--primary">
                        Create Drop
                      </Link>
                    )}
                    <button type="button" className="ig-btn ig-btn--ghost" onClick={handleShare}>
                      Share
                    </button>
                  </>
                ) : (
                  <button type="button" className="ig-btn ig-btn--ghost" onClick={handleShare}>
                    Share
                  </button>
                )}
              </div>
            </div>

            <ul className="ig-stats">
              <li>
                <strong>{liveCount}</strong> drops
              </li>
              {profileUser.primarySkill && (
                <li>
                  <strong style={{ fontWeight: 600 }}>{profileUser.primarySkill}</strong>
                </li>
              )}
            </ul>

            <div className="ig-name-bio">
              <p className="ig-display-name">{displayName}</p>
              {profileUser.bio && <p className="ig-bio">{profileUser.bio}</p>}
              {profileUser.location && (
                <p className="ig-location">{profileUser.location}</p>
              )}
              {profileUser.primarySkill && (
                <p className="ig-skill">{profileUser.primarySkill}</p>
              )}
              <div className="ig-badges">
                <ProfileRoleBadges profileUser={profileUser} viewer={currentUser} />
              </div>
            </div>
          </div>
        </header>

        <nav className="ig-tabs" aria-label="Profile sections">
          <button
            type="button"
            className={`ig-tab${tab === 'drops' ? ' ig-tab--active' : ''}`}
            onClick={() => setTab('drops')}
          >
            Drops
          </button>
          <button
            type="button"
            className={`ig-tab${tab === 'about' ? ' ig-tab--active' : ''}`}
            onClick={() => setTab('about')}
          >
            About
          </button>
          {isCurrentUser && dropsAccess && (
            <button
              type="button"
              className={`ig-tab${tab === 'library' ? ' ig-tab--active' : ''}`}
              onClick={() => setTab('library')}
            >
              Library
            </button>
          )}
        </nav>

        {tab === 'drops' && (
          <>
            {dropsLoading && <div className="ig-empty">Loading drops…</div>}
            {!dropsLoading && drops.length === 0 && (
              <div className="ig-empty">
                <h3>No Drops yet</h3>
                <p>
                  {isCurrentUser
                    ? 'Publish your first limited drop for the feed.'
                    : 'This creator hasn’t published any Drops.'}
                </p>
                {isCurrentUser && dropsAccess && (
                  <Link to="/drops/create" className="ig-btn ig-btn--primary">
                    Create Drop
                  </Link>
                )}
              </div>
            )}
            {!dropsLoading && drops.length > 0 && (
              <div className="ig-grid">
                {drops.map((d) => (
                  <DropCell key={d.id} drop={d} />
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'about' && (
          <div className="ig-about">
            <h3>About</h3>
            <p>{profileUser.bio || 'No bio yet.'}</p>
            {(profileUser.primarySkill || profileUser.secondarySkill) && (
              <div className="ig-skills">
                {profileUser.primarySkill && (
                  <span className="ig-skill-chip">{profileUser.primarySkill}</span>
                )}
                {profileUser.secondarySkill && (
                  <span className="ig-skill-chip">{profileUser.secondarySkill}</span>
                )}
              </div>
            )}
            {isCurrentUser && (
              <div style={{ marginTop: 16 }}>
                <button type="button" className="ig-btn" onClick={() => setIsEditOpen(true)}>
                  Edit profile
                </button>
                <button
                  type="button"
                  className="ig-btn ig-btn--ghost"
                  style={{ marginLeft: 8 }}
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'library' && isCurrentUser && (
          <>
            {libraryLoading && <div className="ig-empty">Loading library…</div>}
            {!libraryLoading && libraryItems.length === 0 && (
              <div className="ig-empty">
                <h3>Library is empty</h3>
                <p>Drops you claim or buy will show up here.</p>
                <Link to="/home" className="ig-btn">
                  Open feed
                </Link>
              </div>
            )}
            {!libraryLoading && libraryItems.length > 0 && (
              <div className="ig-library-list">
                {libraryItems.map((item) => {
                  const drop = item.drop || item;
                  const id = drop.id || item.dropId;
                  const title = drop.title || 'Drop';
                  const cover = drop.coverImage;
                  return (
                    <Link
                      key={item.id || id}
                      to={drop.slug ? `/drops/${drop.slug}` : `/library`}
                      className="ig-library-item"
                    >
                      {cover ? (
                        <img className="ig-library-thumb" src={cover} alt="" />
                      ) : (
                        <div className="ig-library-thumb" />
                      )}
                      <div className="ig-library-meta">
                        <strong>{title}</strong>
                        <span>{drop.category || 'In your library'}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {isEditOpen && (
        <EditProfileModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          user={profileUser}
          onSave={(updated) => {
            if (updated) setProfileUser((u) => ({ ...u, ...updated }));
            setIsEditOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default Profile;
