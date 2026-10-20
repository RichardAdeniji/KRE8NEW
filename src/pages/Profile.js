import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useErrorNavigation } from '../utils/errorHandler';
import { buildApiUrl } from '../utils/api';
import { loginPath } from '../utils/authRedirect';
import { formatDropPrice } from '../utils/money';
import { canAccessDrops, isStaff } from '../utils/staff';
import { fetchMyDrops, fetchDrops, fetchLibrary } from '../utils/dropsApi';
import Navbar from '../components/Navbar';
import EditProfileModal from '../components/EditProfileModal';
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import './ProfileCreator.css';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return parts[0][0].toUpperCase();
}

function sameUser(a, b) {
  if (!a || !b) return false;
  if (a.id != null && b.id != null && String(a.id) === String(b.id)) return true;
  if (a.email && b.email && String(a.email).toLowerCase() === String(b.email).toLowerCase()) return true;
  if (a.username && b.username && String(a.username).toLowerCase() === String(b.username).toLowerCase()) {
    return true;
  }
  return false;
}

/** Public profile by username or id — works with or without auth. */
async function fetchUserProfile(identifier) {
  const token = localStorage.getItem('kre8_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(buildApiUrl(`/users/${encodeURIComponent(identifier)}`), { headers });
  const data = await res.json().catch(() => ({}));

  if (res.ok && data.success && data.user) return { ok: true, user: data.user };
  return {
    ok: false,
    status: res.status,
    message: data.message || (res.status === 404 ? 'Profile not found' : 'Failed to load profile'),
  };
}

function isVideoCover(url = '') {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}

function DropCell({ drop }) {
  const href = `/drops/${drop.slug || drop.id}`;
  const free = drop.isFree === true || !(Number(drop.price) > 0);
  const cover = drop.coverImage || '';
  const video = isVideoCover(cover) || drop.primaryContent?.mediaKind === 'video';

  return (
    <Link
      to={href}
      className="cp-ce"
      aria-label={`Open drop, ${free ? 'Free' : formatDropPrice(drop.price)}`}
    >
      {cover ? (
        video && isVideoCover(cover) ? (
          <video src={cover} muted playsInline preload="metadata" />
        ) : (
          <img src={cover} alt="" loading="lazy" />
        )
      ) : (
        <div className="cp-ce-empty">{drop.title || 'Drop'}</div>
      )}
      <span className={`cp-bd ${free ? 'cp-bd--f' : 'cp-bd--pr'}`}>
        {free ? 'Free' : formatDropPrice(drop.price)}
      </span>
      {video && (
        <span className="cp-bd cp-bd--v" aria-hidden>
          <svg viewBox="0 0 10 10">
            <path d="M2 1l7 4-7 4z" />
          </svg>
        </span>
      )}
    </Link>
  );
}

const IconPlus = () => (
  <svg viewBox="0 0 24 24">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const IconShare = () => (
  <svg viewBox="0 0 24 24">
    <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
  </svg>
);

const IconPin = () => (
  <svg viewBox="0 0 24 24">
    <path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
    <circle cx="12" cy="9" r="2.5" />
  </svg>
);

const Profile = () => {
  const navigate = useNavigate();
  const { username: routeUsername } = useParams();
  const location = useLocation();
  const { user: currentUser, isAuthenticated, loading: authLoading, logout } = useUser();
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
  const viewerIsStaff = isStaff(currentUser);

  // Own profile route: /profile  |  Other: /profile/:username or /p/:username
  const viewingOther = Boolean(routeUsername);

  useEffect(() => {
    // Wait for auth bootstrap only when we need the session (own profile)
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

    const fail = (message, hard = false) => {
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

      // —— Own profile (/profile) ——
      if (!viewingOther) {
        if (!isAuthenticated) {
          navigate(loginPath('/profile'), { replace: true });
          return;
        }
        // Auth says logged in but user object not ready yet — keep spinner
        if (!currentUser) {
          setIsLoading(true);
          return;
        }

        // Show session user immediately so the page never sticks blank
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

      // —— Other profile (/profile/:username or /p/:username) ——
      // Logged-in and logged-out both allowed. Public API, no auth gate.
      const result = await fetchUserProfile(routeUsername);
      if (cancelled || reqId !== requestIdRef.current) return;

      if (!result.ok) {
        fail(result.message, result.status === 404);
        return;
      }

      const mine = isAuthenticated && sameUser(currentUser, result.user);
      finish(result.user, mine);
    };

    load().catch((err) => {
      console.error(err);
      fail('Network error loading profile');
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: key off ids / route, not whole user object
  }, [
    routeUsername,
    viewingOther,
    authLoading,
    isAuthenticated,
    currentUser?.id,
    currentUser?.username,
    navigate,
    location.pathname,
  ]);

  const loadDrops = useCallback(async () => {
    if (!profileUser) return;
    setDropsLoading(true);
    try {
      // Own catalogue (staff pilot)
      if (isCurrentUser && dropsAccess) {
        const data = await fetchMyDrops({ page: 1, limit: 60 });
        setDrops((data.drops || []).filter((d) => d.status !== 'removed' && d.status !== 'draft'));
        return;
      }

      // Anyone with drops access can filter public list by creator
      if (dropsAccess) {
        const data = await fetchDrops({ page: 1, limit: 50 });
        setDrops(
          (data.drops || []).filter(
            (d) =>
              String(d.creatorId) === String(profileUser.id) ||
              String(d.creator?.id) === String(profileUser.id)
          )
        );
        return;
      }

      // Viewers without drops pilot access still see an empty grid (profile identity works)
      setDrops([]);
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
    const h = profileUser?.username || profileUser?.id;
    const url = `${window.location.origin}/p/${h}`;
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

  if (authLoading && !viewingOther) {
    return (
      <div className="cp-page">
        <Navbar />
        <div className="cp-loading">Loading profile…</div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="cp-page">
        <Navbar />
        <div className="cp-loading">Loading profile…</div>
      </div>
    );
  }

  if (loadError || !profileUser) {
    return (
      <div className="cp-page">
        <Navbar />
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

  const handle = profileUser.username || profileUser.email?.split('@')[0] || 'user';
  const displayName = profileUser.fullName || handle;
  const dropCount = drops.length;
  const craft = profileUser.primarySkill || '';
  const skills = [profileUser.primarySkill, profileUser.secondarySkill].filter(Boolean);

  return (
    <div className="cp-page">
      <Helmet>
        <title>{displayName} · KRE8</title>
      </Helmet>
      <Navbar />

      <div className="cp-main">
        <header className="cp-hd">
          <div className="cp-av" aria-hidden={!profileUser.profilePicture}>
            {profileUser.profilePicture ? (
              <img src={profileUser.profilePicture} alt="" />
            ) : (
              initials(displayName)
            )}
          </div>

          <h1 className="cp-un">@{handle}</h1>

          <div className="cp-act">
            {isCurrentUser ? (
              <>
                <button type="button" className="cp-bt" onClick={() => setIsEditOpen(true)}>
                  Edit profile
                </button>
                {dropsAccess && (
                  <Link to="/drops/create" className="cp-bt cp-bt--p">
                    <IconPlus /> Create Drop
                  </Link>
                )}
                <button
                  type="button"
                  className="cp-bt cp-bt--ic"
                  aria-label="Share profile"
                  onClick={handleShare}
                >
                  <IconShare />
                </button>
              </>
            ) : (
              <button type="button" className="cp-bt" onClick={handleShare}>
                <IconShare /> Share
              </button>
            )}
          </div>

          <div className="cp-st">
            <span>
              <span className="n">{dropCount}</span>
              <span className="l">drops</span>
            </span>
            {craft ? <span className="c">{craft}</span> : null}
          </div>

          <div className="cp-id">
            <div className="dn">{displayName}</div>
            {profileUser.bio ? <p>{profileUser.bio}</p> : null}
            {profileUser.location ? (
              <span className="cp-lc">
                <IconPin />
                {profileUser.location}
              </span>
            ) : null}
            {viewerIsStaff ? (
              <div className="cp-sf">
                <ProfileRoleBadges profileUser={profileUser} viewer={currentUser} />
              </div>
            ) : null}
          </div>
        </header>

        <div className="cp-tabs" role="tablist" aria-label="Profile sections">
          <button
            type="button"
            className="cp-tab"
            role="tab"
            aria-selected={tab === 'drops'}
            onClick={() => setTab('drops')}
          >
            Drops
          </button>
          <button
            type="button"
            className="cp-tab"
            role="tab"
            aria-selected={tab === 'about'}
            onClick={() => setTab('about')}
          >
            About
          </button>
          {isCurrentUser && dropsAccess ? (
            <button
              type="button"
              className="cp-tab"
              role="tab"
              aria-selected={tab === 'library'}
              onClick={() => setTab('library')}
            >
              Library
            </button>
          ) : null}
        </div>

        <div role="tabpanel">
          {tab === 'drops' && (
            <>
              {dropsLoading && <div className="cp-loading">Loading drops…</div>}
              {!dropsLoading && drops.length === 0 && (
                <div className="cp-em">
                  <h3>No drops yet</h3>
                  <p>
                    {isCurrentUser
                      ? 'Your first Drop will show up here. Share a video, a design pack or a sound.'
                      : 'Nothing is live right now. Check back soon.'}
                  </p>
                  {isCurrentUser && dropsAccess ? (
                    <Link to="/drops/create" className="cp-bt cp-bt--p">
                      <IconPlus /> Create Drop
                    </Link>
                  ) : null}
                </div>
              )}
              {!dropsLoading && drops.length > 0 && (
                <div className="cp-gr" role="list">
                  {drops.map((d) => (
                    <DropCell key={d.id} drop={d} />
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'about' && (
            <>
              {profileUser.bio || skills.length ? (
                <div className="cp-cd">
                  <h4>Bio</h4>
                  <p>{profileUser.bio || 'No bio yet.'}</p>
                  {skills.length > 0 && (
                    <>
                      <h4>Skills</h4>
                      <div className="cp-ch">
                        {skills.map((s) => (
                          <span key={s}>{s}</span>
                        ))}
                      </div>
                    </>
                  )}
                  {isCurrentUser && (
                    <div style={{ marginTop: 22 }}>
                      <button type="button" className="cp-bt" onClick={() => setIsEditOpen(true)}>
                        Edit profile
                      </button>
                      <button
                        type="button"
                        className="cp-bt"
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
              ) : (
                <div className="cp-em">
                  <h3>Nothing here yet</h3>
                  <p>
                    {isCurrentUser
                      ? 'Add a bio and your skills so people know your craft.'
                      : 'This creator hasn’t added details yet.'}
                  </p>
                  {isCurrentUser ? (
                    <button
                      type="button"
                      className="cp-bt cp-bt--p"
                      onClick={() => setIsEditOpen(true)}
                    >
                      Edit profile
                    </button>
                  ) : null}
                </div>
              )}
            </>
          )}

          {tab === 'library' && isCurrentUser && (
            <>
              <p className="cp-lh">Claimed and purchased · only you can see this</p>
              {libraryLoading && <div className="cp-loading">Loading library…</div>}
              {!libraryLoading && libraryItems.length === 0 && (
                <div className="cp-em">
                  <h3>Library is empty</h3>
                  <p>Drops you claim or buy will show up here.</p>
                  <Link to="/home" className="cp-bt">
                    Open feed
                  </Link>
                </div>
              )}
              {!libraryLoading &&
                libraryItems.map((item) => {
                  const drop = item.drop || item;
                  const id = drop.id || item.dropId;
                  const purchased = item.source === 'purchase' || item.type === 'purchase';
                  return (
                    <Link
                      key={item.id || id}
                      to={drop.slug ? `/drops/${drop.slug}` : '/library'}
                      className="cp-rw"
                    >
                      <div className="cp-th">
                        {drop.coverImage ? <img src={drop.coverImage} alt="" /> : null}
                      </div>
                      <div className="cp-ri">
                        <b>{drop.title || 'Drop'}</b>
                        <span>
                          <span className={`cp-sx${purchased ? ' cp-sx--pu' : ''}`}>
                            {purchased ? 'Purchased' : 'Claimed'}
                          </span>
                          {drop.category || 'In your library'}
                        </span>
                      </div>
                    </Link>
                  );
                })}
            </>
          )}
        </div>
      </div>

      {isEditOpen && (
        <EditProfileModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          user={profileUser}
          onUpdateProfile={(updated) => {
            if (updated) setProfileUser((u) => ({ ...u, ...updated }));
            setIsEditOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default Profile;
