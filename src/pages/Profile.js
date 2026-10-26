import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useErrorNavigation } from '../utils/errorHandler';
import { loginPath } from '../utils/authRedirect';
import { canAccessDrops, isStaff } from '../utils/staff';
import { fetchMyDrops, fetchDrops, fetchLibrary } from '../utils/dropsApi';
import EditProfileModal from '../components/EditProfileModal';
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import ProfileRegular from './ProfileRegular';
import {
  DropCell,
  displayUsername,
  IconPlus,
  IconShare,
  IconPin,
  fetchUserProfile,
  sameUser,
} from './ProfileHelpers';
import './ProfileCreator.css';

const Profile = function Profile() {
  const navigate = useNavigate();
  const params = useParams();
  const routeUsername = params.username;
  const location = useLocation();
  const userCtx = useUser();
  const currentUser = userCtx.user;
  const isAuthenticated = userCtx.isAuthenticated;
  const authLoading = userCtx.loading;
  const navigateToError = useErrorNavigation();

  const [profileUser, setProfileUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [tab, setTab] = useState('drops');
  const [drops, setDrops] = useState([]);
  const [dropsLoading, setDropsLoading] = useState(false);
  const [libraryItems, setLibraryItems] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const requestIdRef = useRef(0);
  const dropsAccess = canAccessDrops(currentUser);
  const viewingOther = Boolean(routeUsername);
  const showLibraryTab = isCurrentUser && dropsAccess;
  const ownerIsStaff = isStaff(profileUser);

  useEffect(() => {
    if (!viewingOther && authLoading) return;

    const reqId = ++requestIdRef.current;
    let cancelled = false;

    const finish = (user, mine) => {
      if (cancelled || reqId !== requestIdRef.current) return;
      setProfileUser(user);
      setIsCurrentUser(!!mine);
      setLoadError('');
      setIsLoading(false);
    };

    const fail = (message, hard) => {
      if (cancelled || reqId !== requestIdRef.current) return;
      setProfileUser(null);
      setIsCurrentUser(false);
      setLoadError(message || 'Failed to load profile');
      setIsLoading(false);
      if (hard) navigateToError(new Error(message || 'Profile not found'));
    };

    const load = async () => {
      setIsLoading(true);
      setLoadError('');
      setDrops([]);
      setTab('drops');

      if (!viewingOther) {
        if (!isAuthenticated) {
          navigate(loginPath('/profile'), { replace: true });
          return;
        }
        if (!currentUser) {
          setIsLoading(true);
          return;
        }

        finish(currentUser, true);

        const handle = currentUser.username;
        if (handle && handle !== currentUser.email) {
          const result = await fetchUserProfile(handle);
          if (cancelled || reqId !== requestIdRef.current) return;
          if (result.ok) {
            setProfileUser(result.user);
            setIsCurrentUser(true);
          }
        }
        return;
      }

      const result2 = await fetchUserProfile(routeUsername);
      if (cancelled || reqId !== requestIdRef.current) return;

      if (!result2.ok) {
        fail(result2.message, result2.status === 404);
        return;
      }

      const mine = isAuthenticated && sameUser(currentUser, result2.user);
      finish(result2.user, mine);
    };

    load().catch((err) => {
      console.error(err);
      fail('Network error loading profile');
    });

    return () => {
      cancelled = true;
    };
  }, [
    routeUsername,
    viewingOther,
    authLoading,
    isAuthenticated,
    currentUser && currentUser.id,
    currentUser && currentUser.username,
    navigate,
    location.pathname,
  ]);

  const loadDrops = useCallback(async () => {
    if (!profileUser || !ownerIsStaff) return;
    setDropsLoading(true);
    try {
      if (isCurrentUser && dropsAccess) {
        const data = await fetchMyDrops({ page: 1, limit: 60 });
        setDrops(
          (data.drops || []).filter((d) => d.status !== 'removed' && d.status !== 'draft')
        );
        return;
      }

      if (dropsAccess) {
        const data2 = await fetchDrops({ page: 1, limit: 50 });
        setDrops(
          (data2.drops || []).filter(
            (d) =>
              String(d.creatorId) === String(profileUser.id) ||
              String(d.creator && d.creator.id) === String(profileUser.id)
          )
        );
        return;
      }

      setDrops([]);
    } catch (e) {
      console.error(e);
      setDrops([]);
    } finally {
      setDropsLoading(false);
    }
  }, [profileUser, isCurrentUser, dropsAccess, ownerIsStaff]);

  useEffect(() => {
    if (profileUser && ownerIsStaff && tab === 'drops') loadDrops();
  }, [profileUser, ownerIsStaff, tab, loadDrops]);

  useEffect(() => {
    if (!showLibraryTab || tab !== 'library' || !ownerIsStaff) return;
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
  }, [showLibraryTab, tab, ownerIsStaff]);

  const handleShare = async () => {
    const h = displayUsername((profileUser && profileUser.username) || (profileUser && profileUser.id));
    const url = window.location.origin + '/p/' + h;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      toast.success('Profile link copied');
    } catch (e) {
      toast.error('Could not copy link');
    }
  };

  if (authLoading && !viewingOther) {
    return (
      <div className="cp-page">
        <div className="cp-loading">Loading profile...</div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="cp-page">
        <div className="cp-loading">Loading profile...</div>
      </div>
    );
  }

  if (loadError || !profileUser) {
    return (
      <div className="cp-page">
        <div className="cp-main">
          <div className="cp-em">
            <h3>Profile not found</h3>
            <p>{loadError || 'This profile may have been removed or the username changed.'}</p>
            <Link to="/home" className="cp-bt">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!ownerIsStaff) {
    return (
      <ProfileRegular
        profileUser={profileUser}
        currentUser={currentUser}
        isCurrentUser={isCurrentUser}
        onProfileUpdate={(updated) => {
          setProfileUser((u) => Object.assign({}, u, updated));
        }}
      />
    );
  }

  const handle = displayUsername(
    profileUser.username ||
      (profileUser.email ? profileUser.email.split('@')[0] : '') ||
      'user'
  );
  const displayName = profileUser.fullName || handle;

  return (
    <div className="cp-page">
      <Helmet>
        <title>{displayName + ' · KRE8'}</title>
      </Helmet>

      <div className="cp-main">
        <header className="cp-hd">
          <div className="cp-av" aria-hidden={!profileUser.profilePicture}>
            {profileUser.profilePicture ? (
              <img src={profileUser.profilePicture} alt="" />
            ) : (
              (displayName || '?')[0].toUpperCase()
            )}
          </div>
          <div className="cp-hd-text">
            <h1 className="cp-name">{displayName}</h1>
            <p className="cp-handle">@{handle}</p>
            <ProfileRoleBadges profileUser={profileUser} viewer={currentUser} />
            {profileUser.location ? (
              <p className="cp-loc">
                <IconPin /> {profileUser.location}
              </p>
            ) : null}
            {profileUser.bio ? <p className="cp-bio">{profileUser.bio}</p> : null}
          </div>
          <div className="cp-hd-actions">
            {isCurrentUser ? (
              <button type="button" className="cp-bt" onClick={() => setIsEditOpen(true)}>
                Edit profile
              </button>
            ) : null}
            <button type="button" className="cp-bt cp-bt--ghost" onClick={handleShare}>
              <IconShare /> Share
            </button>
            {isCurrentUser && dropsAccess ? (
              <Link to="/drops/create" className="cp-bt cp-bt--primary">
                <IconPlus /> New Drop
              </Link>
            ) : null}
          </div>
        </header>

        <nav className="cp-tabs" aria-label="Profile sections">
          <button
            type="button"
            className={tab === 'drops' ? 'active' : ''}
            onClick={() => setTab('drops')}
          >
            Drops
          </button>
          {showLibraryTab ? (
            <button
              type="button"
              className={tab === 'library' ? 'active' : ''}
              onClick={() => setTab('library')}
            >
              Library
            </button>
          ) : null}
        </nav>

        {tab === 'drops' && (
          <section className="cp-grid-wrap">
            {dropsLoading && <div className="cp-loading">Loading drops…</div>}
            {!dropsLoading && drops.length === 0 && (
              <div className="cp-em">
                <p>No drops yet.</p>
                {isCurrentUser ? (
                  <Link to="/drops/create" className="cp-bt cp-bt--primary">
                    Create a Drop
                  </Link>
                ) : null}
              </div>
            )}
            {!dropsLoading && drops.length > 0 && (
              <div className="cp-grid">
                {drops.map((d) => (
                  <DropCell key={d.id} drop={d} />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'library' && showLibraryTab && (
          <section className="cp-grid-wrap">
            {libraryLoading && <div className="cp-loading">Loading library…</div>}
            {!libraryLoading && libraryItems.length === 0 && (
              <div className="cp-em">
                <p>No purchases yet.</p>
                <Link to="/drops" className="cp-bt">
                  Browse Drops
                </Link>
              </div>
            )}
            {!libraryLoading && libraryItems.length > 0 && (
              <div className="cp-grid">
                {libraryItems.map((ent) => {
                  const drop = ent.drop || ent;
                  return <DropCell key={ent.id || drop.id} drop={drop} />;
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {isEditOpen && (
        <EditProfileModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          user={profileUser}
          onUpdateProfile={(updated) => {
            if (updated) setProfileUser((u) => Object.assign({}, u, updated));
            setIsEditOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default Profile;
