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
import { fetchMyDrops, fetchDrops, fetchLibrary, getAssetStreamUrl } from '../utils/dropsApi';
import Navbar from '../components/Navbar';
import EditProfileModal from '../components/EditProfileModal';
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import ProfileRegular from './ProfileRegular';
import './ProfileCreator.css';

function displayUsername(value) {
  return String(value || '').replace(/^@+/, '').trim() || 'user';
}

function initials(name) {
  var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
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
  var token = localStorage.getItem('kre8_token');
  var headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;

  var res = await fetch(buildApiUrl('/users/' + encodeURIComponent(identifier)), { headers: headers });
  var data = await res.json().catch(function () {
    return {};
  });

  if (res.ok && data.success && data.user) return { ok: true, user: data.user };
  return {
    ok: false,
    status: res.status,
    message: data.message || (res.status === 404 ? 'Profile not found' : 'Failed to load profile'),
  };
}

function isVideoUrl(url) {
  var s = String(url || '').split('?')[0].toLowerCase();
  if (!s) return false;
  return /\.(mp4|webm|mov|m4v|mkv)$/i.test(s) || s.indexOf('/video') !== -1 || s.indexOf('/stream') !== -1;
}

function isImageUrl(url) {
  var s = String(url || '').split('?')[0].toLowerCase();
  if (!s) return false;
  if (isVideoUrl(s)) return false;
  return /\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(s) || s.indexOf('/image') !== -1 || s.indexOf('/photo') !== -1;
}

/** Static image poster for the grid — never a video URL. */
function resolveImageThumb(drop) {
  var list = [
    drop.thumbnail,
    drop.thumbUrl,
    drop.poster,
    drop.coverImage,
    drop.primaryContent && drop.primaryContent.poster,
    drop.primaryContent && drop.primaryContent.thumbnail,
    drop.primaryContent && drop.primaryContent.coverUrl,
    drop.previewUrl,
  ].filter(Boolean);

  for (var i = 0; i < list.length; i++) {
    if (isImageUrl(list[i])) return list[i];
    if (!isVideoUrl(list[i]) && !/\.(mp3|wav|m4a|aac)$/i.test(list[i])) return list[i];
  }
  return '';
}

function resolvePublicVideoSrc(drop) {
  var list = [
    drop.coverImage,
    drop.previewUrl,
    drop.primaryContent && drop.primaryContent.url,
    drop.primaryContent && drop.primaryContent.fileUrl,
    drop.primaryContent && drop.primaryContent.mediaUrl,
    drop.primaryContent && drop.primaryContent.storageUrl,
    drop.videoUrl,
    drop.mediaUrl,
  ].filter(Boolean);

  for (var i = 0; i < list.length; i++) {
    if (isVideoUrl(list[i])) return list[i];
  }
  if (drop.primaryContent && drop.primaryContent.mediaKind === 'video') {
    return list[0] || '';
  }
  return '';
}

function isVideoDrop(drop) {
  if (drop.primaryContent && drop.primaryContent.mediaKind === 'video') return true;
  if (isVideoUrl(drop.coverImage)) return true;
  if (isVideoUrl(drop.previewUrl)) return true;
  if (isVideoUrl(drop.videoUrl)) return true;
  return false;
}

/**
 * Profile grid thumb:
 * 1) Prefer a real image cover.
 * 2) If only video exists, lazy-load it when near the viewport, seek to first frame,
 *    capture a canvas still, then show that image (so the grid stays light).
 */
function DropThumb(props) {
  var drop = props.drop;
  var cellRef = useRef(null);
  var videoRef = useRef(null);
  var imageThumb = resolveImageThumb(drop);
  var [near, setNear] = useState(false);
  var [frameUrl, setFrameUrl] = useState('');
  var [streamSrc, setStreamSrc] = useState('');
  var [failed, setFailed] = useState(false);
  var capturingRef = useRef(false);

  var needsVideoFrame = !imageThumb && isVideoDrop(drop);

  useEffect(
    function () {
      if (!needsVideoFrame) return undefined;
      var el = cellRef.current;
      if (!el || typeof IntersectionObserver === 'undefined') {
        setNear(true);
        return undefined;
      }
      var obs = new IntersectionObserver(
        function (entries) {
          if (entries[0] && entries[0].isIntersecting) {
            setNear(true);
            obs.disconnect();
          }
        },
        { rootMargin: '200px 0px', threshold: 0.01 }
      );
      obs.observe(el);
      return function () {
        obs.disconnect();
      };
    },
    [needsVideoFrame, drop.id]
  );

  useEffect(
    function () {
      if (!needsVideoFrame || !near || frameUrl || failed) return undefined;
      var cancelled = false;
      var primary = drop.primaryContent;

      (async function () {
        var publicSrc = resolvePublicVideoSrc(drop);
        if (publicSrc) {
          if (!cancelled) setStreamSrc(publicSrc);
          return;
        }
        if (primary && primary.id && drop.id) {
          try {
            var data = await getAssetStreamUrl(drop.id, primary.id);
            if (!cancelled && data && data.success && data.url) {
              setStreamSrc(data.url);
              return;
            }
          } catch (e) {
            /* fall through */
          }
        }
        if (!cancelled) setFailed(true);
      })();

      return function () {
        cancelled = true;
      };
    },
    [needsVideoFrame, near, drop, frameUrl, failed]
  );

  useEffect(
    function () {
      if (!streamSrc || frameUrl || capturingRef.current) return undefined;
      var v = videoRef.current;
      if (!v) return undefined;

      var capture = function () {
        if (capturingRef.current || frameUrl) return;
        try {
          if (v.videoWidth < 2 || v.videoHeight < 2) return;
          capturingRef.current = true;
          var canvas = document.createElement('canvas');
          var w = Math.min(v.videoWidth, 480);
          var h = Math.round((v.videoHeight / v.videoWidth) * w);
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          if (!ctx) {
            capturingRef.current = false;
            return;
          }
          ctx.drawImage(v, 0, 0, w, h);
          var url = canvas.toDataURL('image/jpeg', 0.82);
          setFrameUrl(url);
          try {
            v.pause();
            v.removeAttribute('src');
            v.load();
          } catch (e2) {
            /* ignore */
          }
        } catch (e) {
          capturingRef.current = false;
          setFailed(true);
        }
      };

      var pin = function () {
        try {
          if (v.readyState >= 2) {
            if (v.currentTime < 0.05) {
              v.currentTime = 0.08;
            } else {
              capture();
            }
          }
        } catch (e3) {
          /* seek may fail until metadata */
        }
      };

      var onSeeked = function () {
        capture();
      };
      var onLoaded = function () {
        pin();
      };
      var onError = function () {
        setFailed(true);
      };

      v.addEventListener('loadeddata', onLoaded);
      v.addEventListener('loadedmetadata', onLoaded);
      v.addEventListener('seeked', onSeeked);
      v.addEventListener('error', onError);
      if (v.readyState >= 2) pin();

      return function () {
        v.removeEventListener('loadeddata', onLoaded);
        v.removeEventListener('loadedmetadata', onLoaded);
        v.removeEventListener('seeked', onSeeked);
        v.removeEventListener('error', onError);
      };
    },
    [streamSrc, frameUrl]
  );

  var showImg = imageThumb || frameUrl;

  return (
    <div className="cp-ce-media" ref={cellRef}>
      {showImg ? (
        <img src={showImg} alt="" loading="lazy" decoding="async" />
      ) : needsVideoFrame && streamSrc && !failed ? (
        <video
          ref={videoRef}
          src={streamSrc}
          muted
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
          aria-hidden
        />
      ) : (
        <div className="cp-ce-empty">{drop.title || 'Drop'}</div>
      )}
    </div>
  );
}

function DropCell(props) {
  var drop = props.drop;
  var href = '/drops/' + (drop.slug || drop.id);
  var free = drop.isFree === true || !(Number(drop.price) > 0);
  var isVid = isVideoDrop(drop);
  var label = free ? 'Open drop' : 'Open drop, ' + formatDropPrice(drop.price);

  return (
    <Link to={href} className="cp-ce" aria-label={label}>
      <DropThumb drop={drop} />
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

const Profile = function Profile() {
  var navigate = useNavigate();
  var params = useParams();
  var routeUsername = params.username;
  var location = useLocation();
  var userCtx = useUser();
  var currentUser = userCtx.user;
  var isAuthenticated = userCtx.isAuthenticated;
  var authLoading = userCtx.loading;
  var navigateToError = useErrorNavigation();

  var profileUserState = useState(null);
  var profileUser = profileUserState[0];
  var setProfileUser = profileUserState[1];
  var isLoadingState = useState(true);
  var isLoading = isLoadingState[0];
  var setIsLoading = isLoadingState[1];
  var loadErrorState = useState('');
  var loadError = loadErrorState[0];
  var setLoadError = loadErrorState[1];
  var isCurrentUserState = useState(false);
  var isCurrentUser = isCurrentUserState[0];
  var setIsCurrentUser = isCurrentUserState[1];
  var isEditOpenState = useState(false);
  var isEditOpen = isEditOpenState[0];
  var setIsEditOpen = isEditOpenState[1];
  var tabState = useState('drops');
  var tab = tabState[0];
  var setTab = tabState[1];
  var dropsState = useState([]);
  var drops = dropsState[0];
  var setDrops = dropsState[1];
  var dropsLoadingState = useState(false);
  var dropsLoading = dropsLoadingState[0];
  var setDropsLoading = dropsLoadingState[1];
  var libraryItemsState = useState([]);
  var libraryItems = libraryItemsState[0];
  var setLibraryItems = libraryItemsState[1];
  var libraryLoadingState = useState(false);
  var libraryLoading = libraryLoadingState[0];
  var setLibraryLoading = libraryLoadingState[1];

  var requestIdRef = useRef(0);
  var dropsAccess = canAccessDrops(currentUser);
  var viewerIsStaff = isStaff(currentUser);
  var viewingOther = Boolean(routeUsername);
  var showLibraryTab = isCurrentUser && dropsAccess;
  var ownerIsStaff = isStaff(profileUser);

  useEffect(
    function () {
      if (!viewingOther && authLoading) return;

      var reqId = ++requestIdRef.current;
      var cancelled = false;

      var finish = function (user, mine) {
        if (cancelled || reqId !== requestIdRef.current) return;
        setProfileUser(user);
        setIsCurrentUser(!!mine);
        setLoadError('');
        setIsLoading(false);
      };

      var fail = function (message, hard) {
        if (cancelled || reqId !== requestIdRef.current) return;
        setProfileUser(null);
        setIsCurrentUser(false);
        setLoadError(message || 'Failed to load profile');
        setIsLoading(false);
        if (hard) navigateToError(new Error(message || 'Profile not found'));
      };

      var load = async function () {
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

          var handle = currentUser.username;
          if (handle && handle !== currentUser.email) {
            var result = await fetchUserProfile(handle);
            if (cancelled || reqId !== requestIdRef.current) return;
            if (result.ok) {
              setProfileUser(result.user);
              setIsCurrentUser(true);
            }
          }
          return;
        }

        var result2 = await fetchUserProfile(routeUsername);
        if (cancelled || reqId !== requestIdRef.current) return;

        if (!result2.ok) {
          fail(result2.message, result2.status === 404);
          return;
        }

        var mine = isAuthenticated && sameUser(currentUser, result2.user);
        finish(result2.user, mine);
      };

      load().catch(function (err) {
        console.error(err);
        fail('Network error loading profile');
      });

      return function () {
        cancelled = true;
      };
    },
    [
      routeUsername,
      viewingOther,
      authLoading,
      isAuthenticated,
      currentUser && currentUser.id,
      currentUser && currentUser.username,
      navigate,
      location.pathname,
    ]
  );

  var loadDrops = useCallback(
    async function () {
      if (!profileUser || !ownerIsStaff) return;
      setDropsLoading(true);
      try {
        if (isCurrentUser && dropsAccess) {
          var data = await fetchMyDrops({ page: 1, limit: 60 });
          setDrops(
            (data.drops || []).filter(function (d) {
              return d.status !== 'removed' && d.status !== 'draft';
            })
          );
          return;
        }

        if (dropsAccess) {
          var data2 = await fetchDrops({ page: 1, limit: 50 });
          setDrops(
            (data2.drops || []).filter(function (d) {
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
    },
    [profileUser, isCurrentUser, dropsAccess, ownerIsStaff]
  );

  useEffect(
    function () {
      if (profileUser && ownerIsStaff && tab === 'drops') loadDrops();
    },
    [profileUser, ownerIsStaff, tab, loadDrops]
  );

  useEffect(
    function () {
      if (!showLibraryTab || tab !== 'library' || !ownerIsStaff) return;
      var cancelled = false;
      setLibraryLoading(true);
      fetchLibrary({ page: 1, limit: 40 })
        .then(function (data) {
          if (cancelled) return;
          var items = data.entitlements || data.items || data.library || [];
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
    },
    [showLibraryTab, tab, ownerIsStaff]
  );

  var handleShare = async function () {
    var h = displayUsername((profileUser && profileUser.username) || (profileUser && profileUser.id));
    var url = window.location.origin + '/p/' + h;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        var ta = document.createElement('textarea');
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

  var handle = displayUsername(
    profileUser.username ||
      (profileUser.email ? profileUser.email.split('@')[0] : '') ||
      'user'
  );
  var displayName = profileUser.fullName || handle;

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
                  var linkTo = drop.slug ? '/drops/' + drop.slug : '/library';
                  var sxClass = purchased ? 'cp-sx cp-sx--pu' : 'cp-sx';
                  return (
                    <Link key={item.id || id} to={linkTo} className="cp-rw">
                      <div className="cp-th">
                        <DropThumb drop={drop} />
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
          onClose={function () {
            setIsEditOpen(false);
          }}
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
