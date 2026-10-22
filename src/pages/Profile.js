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
import ProfileRegular from './ProfileRegular';
import './ProfileCreator.css';

function displayUsername(value) {
  return String(value || '').replace(/^@+/, '').trim() || 'user';
}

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

async function fetchUserProfile(identifier) {
  const token = localStorage.getItem('kre8_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch(buildApiUrl('/users/' + encodeURIComponent(identifier)), { headers });
  const data = await res.json().catch(() => ({}));

  if (res.ok && data.success && data.user) return { ok: true, user: data.user };
  return {
    ok: false,
    status: res.status,
    message: data.message || (res.status === 404 ? 'Profile not found' : 'Failed to load profile'),
  };
}

function isVideoUrl(url) {
  var s = String(url || '');
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(s) || /\/video\//i.test(s);
}

function resolveDropVideoSrc(drop) {
  var candidates = [
    drop.coverImage,
    drop.primaryContent && drop.primaryContent.url,
    drop.primaryContent && drop.primaryContent.fileUrl,
    drop.primaryContent && drop.primaryContent.mediaUrl,
    drop.primaryContent && drop.primaryContent.storageUrl,
    drop.primaryContent && drop.primaryContent.src,
    drop.videoUrl,
    drop.mediaUrl,
  ].filter(Boolean);

  for (var i = 0; i < candidates.length; i++) {
    if (isVideoUrl(candidates[i])) return candidates[i];
  }
  if (drop.primaryContent && drop.primaryContent.mediaKind === 'video') {
    return candidates[0] || '';
  }
  return '';
}

function VideoFirstFrame(props) {
  var src = props.src;
  var ref = useRef(null);

  useEffect(
    function () {
      var el = ref.current;
      if (!el) return undefined;

      var pinFrame = function () {
        try {
          if (el.currentTime < 0.08) el.currentTime = 0.08;
        } catch (e) {
          /* ignore */
        }
        el.pause();
      };

      el.addEventListener('loadedmetadata', pinFrame);
      el.addEventListener('loadeddata', pinFrame);
      el.addEventListener('seeked', function () {
        el.pause();
      });
      if (el.readyState >= 1) pinFrame();

      return function () {
        el.removeEventListener('loadedmetadata', pinFrame);
        el.removeEventListener('loadeddata', pinFrame);
      };
    },
    [src]
  );

  return React.createElement('video', {
    ref: ref,
    src: src,
    muted: true,
    playsInline: true,
    preload: 'metadata',
    'aria-hidden': true,
  });
}

function DropCell(props) {
  var drop = props.drop;
  var href = '/drops/' + (drop.slug || drop.id);
  var free = drop.isFree === true || !(Number(drop.price) > 0);
  var cover = drop.coverImage || '';
  var videoSrc = resolveDropVideoSrc(drop);
  var isVid =
    Boolean(videoSrc) ||
    (drop.primaryContent && drop.primaryContent.mediaKind === 'video') ||
    isVideoUrl(cover);

  var label = free ? 'Open drop' : 'Open drop, ' + formatDropPrice(drop.price);

  return (
    <Link to={href} className="cp-ce" aria-label={label}>
      {videoSrc ? (
        <VideoFirstFrame src={videoSrc} />
      ) : cover ? (
        <img src={cover} alt="" loading="lazy" />
      ) : (
        <div className="cp-ce-empty">{drop.title || 'Drop'}</div>
      )}
      {!free && <span className="cp-bd cp-bd--pr">{formatDropPrice(drop.price)}</span>}
      {isVid && (
        <span className="cp-bd cp-bd--v" aria-hidden>
          <svg viewBox="0 0 10 10">
            <path d="M2 1l7 4-7 4z" />
          </svg>
        </span>
      )}
    </Link>
  );
}

function IconPlus() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconShare() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
    </svg>
  );
}

function IconPin() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </svg>
  );
}

const Profile = () => {
  const navigate = useNavigate();
  const { username: routeUsername } = useParams();
  const location = useLocation();
  const { user: currentUser, isAuthenticated, loading: authLoading } = useUser();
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

      const result = await fetchUserProfile(routeUsername);
      if (cancelled || reqId !== requestIdRef.current) return;

      if (!result.ok) {
        fail(result.message, result.status === 404);
        return;
      }

      const mine = isAuthenticated && sameUser(currentUser, result.user);
      finish(result.user, mine);
    };

    load().catch(function (err) {
      console.error(err);
      fail('Network error loading profile');
    });

    return function () {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          (data.drops || []).filter(function (d) {
            return d.status !== 'removed' && d.status !== 'draft';
          })
        );
        return;
      }

      if (dropsAccess) {
        const data = await fetchDrops({ page: 1, limit: 50 });
        setDrops(
          (data.drops || []).filter(function (d) {
            return (
              String(d.creatorId) === String(profileUser.id) ||
              String(d.creator && d.creator.id) === String(profileUser.id)
            );
          })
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
      .then(function (data) {
        if (cancelled) return;
        const items = data.entitlements || data.items || data.library || [];
        setLibraryItems(Array.isArray(items) ? items : []);
      })
      .catch(function () {
        if (!cancelled) setLibraryItems([]);
      })
      .finally(function () {
        if (!cancelled) setLibraryLoading(false);
      });
    return function () {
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
        <Navbar />
        <div className="cp-loading">Loading profile...</div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="cp-page">
        <Navbar />
        <div className="cp-loading">Loading profile...</div>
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

  if (!ownerIsStaff) {
    return (
      <ProfileRegular
        profileUser={profileUser}
        currentUser={currentUser}
        isCurrentUser={isCurrentUser}
        onProfileUpdate={function (updated) {
          setProfileUser(function (u) {
            return Object.assign({}, u, updated);
          });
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

          <h1 className="cp-un">{handle}</h1>

          <div className="cp-act">
            {isCurrentUser ? (
              <>
                <button type="button" className="cp-bt" onClick={function () { setIsEditOpen(true); }}>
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

        {showLibraryTab ? (
          <div className="cp-tabs" role="tablist" aria-label="Profile sections">
            <button
              type="button"
              className="cp-tab"
              role="tab"
              aria-selected={tab === 'drops'}
              onClick={function () { setTab('drops'); }}
            >
              Drops
            </button>
            <button
              type="button"
              className="cp-tab"
              role="tab"
              aria-selected={tab === 'library'}
              onClick={function () { setTab('library'); }}
            >
              Library
            </button>
          </div>
        ) : (
          <div className="cp-tabs" role="tablist" aria-label="Profile sections">
            <button type="button" className="cp-tab" role="tab" aria-selected>
              Drops
            </button>
          </div>
        )}

        <div role="tabpanel">
          {tab === 'drops' && (
            <>
              {dropsLoading && <div className="cp-loading">Loading drops...</div>}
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
                  {drops.map(function (d) {
                    return <DropCell key={d.id} drop={d} />;
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'library' && showLibraryTab && (
            <>
              <p className="cp-lh">Claimed and purchased · only you can see this</p>
              {libraryLoading && <div className="cp-loading">Loading library...</div>}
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
                libraryItems.map(function (item) {
                  var drop = item.drop || item;
                  var id = drop.id || item.dropId;
                  var purchased = item.source === 'purchase' || item.type === 'purchase';
                  var libVideo = resolveDropVideoSrc(drop);
                  var linkTo = drop.slug ? '/drops/' + drop.slug : '/library';
                  var sxClass = purchased ? 'cp-sx cp-sx--pu' : 'cp-sx';
                  return (
                    <Link key={item.id || id} to={linkTo} className="cp-rw">
                      <div className="cp-th">
                        {libVideo ? (
                          <VideoFirstFrame src={libVideo} />
                        ) : drop.coverImage ? (
                          <img src={drop.coverImage} alt="" />
                        ) : null}
                      </div>
                      <div className="cp-ri">
                        <b>{drop.title || 'Drop'}</b>
                        <span>
                          <span className={sxClass}>{purchased ? 'Purchased' : 'Claimed'}</span>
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
          onClose={function () { setIsEditOpen(false); }}
          user={profileUser}
          onUpdateProfile={function (updated) {
            if (updated) {
              setProfileUser(function (u) {
                return Object.assign({}, u, updated);
              });
            }
            setIsEditOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default Profile;
