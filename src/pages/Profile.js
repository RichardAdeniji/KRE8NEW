import React, { useState, useEffect, useCallback } from 'react';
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
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return parts[0][0].toUpperCase();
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

function isVideoCover(url = '') {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}

function DropCell({ drop }) {
  const href = `/drops/${drop.slug || drop.id}`;
  const free = drop.isFree === true || !(Number(drop.price) > 0);
  const cover = drop.coverImage || '';
  const video = isVideoCover(cover) || drop.primaryContent?.mediaKind === 'video';

  return (
    <Link to={href} className="cp-ce" aria-label={`Open drop, ${free ? 'Free' : formatDropPrice(drop.price)}`}>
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
  const viewerIsStaff = isStaff(currentUser);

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
        setDrops((data.drops || []).filter((d) => d.status !== 'removed' && d.status !== 'draft'));
      } else if (dropsAccess) {
        const data = await fetchDrops({ page: 1, limit: 50 });
        setDrops(
          (data.drops || []).filter(
            (d) => d.creatorId === profileUser.id || d.creator?.id === profileUser.id
          )
        );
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

  if (loading || isLoading) {
    return (
      <div className="cp-page">
        <Navbar />
        <div className="cp-loading">Loading profile…</div>
      </div>
    );
  }

  if (!profileUser) return null;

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
                <button type="button" className="cp-bt cp-bt--ic" aria-label="Share profile" onClick={handleShare}>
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
                    <button type="button" className="cp-bt cp-bt--p" onClick={() => setIsEditOpen(true)}>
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
