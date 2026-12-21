import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useErrorNavigation } from '../utils/errorHandler';
import { loginPath } from '../utils/authRedirect';
import { canAccessDrops } from '../utils/staff';
import { fetchMyDrops, fetchDrops, fetchLibrary, startCheckout, deleteDrop } from '../utils/dropsApi';
import { formatDropPrice } from '../utils/money';
import EditProfileModal from '../components/EditProfileModal';
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import ProfileRegular from './ProfileRegular';
import DropPreviewModal from '../components/DropPreviewModal';
import {
  DropThumb,
  isPaidLocked,
  displayUsername,
  IconPlus,
  IconShare,
  IconPin,
  fetchUserProfile,
  sameUser,
} from './ProfileHelpers';
import './ProfileCreator.css';

function dropBelongsToOwner(drop, ownerId) {
  if (!drop || ownerId == null) return false;
  var oid = String(ownerId);
  if (drop.creatorId != null && String(drop.creatorId) === oid) return true;
  if (drop.creator && drop.creator.id != null && String(drop.creator.id) === oid) return true;
  return false;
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
  var logout = userCtx.logout;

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
  var profileStatsState = useState({ drops: 0, views: 0, likes: 0 });
  var profileStats = profileStatsState[0];
  var setProfileStats = profileStatsState[1];
  var previewDropState = useState(null);
  var previewDrop = previewDropState[0];
  var setPreviewDrop = previewDropState[1];
  var menuDropState = useState(null);
  var menuDrop = menuDropState[0];
  var setMenuDrop = menuDropState[1];
  var deletingIdState = useState(null);
  var deletingId = deletingIdState[0];
  var setDeletingId = deletingIdState[1];

  var requestIdRef = useRef(0);
  var dropsRequestIdRef = useRef(0);
  var dropsAccess = canAccessDrops(currentUser);
  var viewingOther = Boolean(routeUsername);
  var showLibraryTab = isCurrentUser && dropsAccess;
  var ownerCanDrops = canAccessDrops(profileUser);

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
        dropsRequestIdRef.current += 1;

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
              if (result.stats) setProfileStats(result.stats);
            }
          }
          return;
        }

        var result2 = await fetchUserProfile(routeUsername);
        if (cancelled || reqId !== requestIdRef.current) return;

        if (!result2.ok) {
          console.error('Profile fetch failed:', result2.message, 'status:', result2.status, 'identifier:', routeUsername);
          fail(result2.message, result2.status === 404);
          return;
        }

        var mine = isAuthenticated && sameUser(currentUser, result2.user);
        finish(result2.user, mine);
        if (result2.stats) setProfileStats(result2.stats);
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
      if (!profileUser || !profileUser.id || !ownerCanDrops) return;

      var ownerId = profileUser.id;
      var reqId = ++dropsRequestIdRef.current;
      setDropsLoading(true);

      try {
        var list = [];

        if (isCurrentUser && dropsAccess) {
          var data = await fetchMyDrops({ page: 1, limit: 60 });
          list = (data.drops || []).filter(function (d) {
            return d.status !== 'removed' && d.status !== 'draft';
          });
        } else {
          var data2 = await fetchDrops({
            page: 1,
            limit: 60,
            creatorId: ownerId,
            ranked: false,
            skipCache: true,
          });
          list = data2.drops || [];
        }

        list = list.filter(function (d) {
          return dropBelongsToOwner(d, ownerId);
        });

        if (reqId !== dropsRequestIdRef.current) return;
        setDrops(list);
      } catch (e) {
        console.error(e);
        if (reqId !== dropsRequestIdRef.current) return;
        setDrops([]);
      } finally {
        if (reqId === dropsRequestIdRef.current) {
          setDropsLoading(false);
        }
      }
    },
    [profileUser, isCurrentUser, dropsAccess, ownerCanDrops]
  );

  useEffect(
    function () {
      if (profileUser && ownerCanDrops && tab === 'drops') loadDrops();
    },
    [profileUser, ownerCanDrops, tab, loadDrops]
  );

  useEffect(
    function () {
      if (!showLibraryTab || tab !== 'library' || !ownerCanDrops) return;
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
    [showLibraryTab, tab, ownerCanDrops]
  );

  var openDropFromProfile = async function (d) {
    if (!d) return;
    if (isCurrentUser) {
      setMenuDrop(function (prev) {
        return prev && prev.id === d.id ? null : d;
      });
      return;
    }

    var isFree = d.isFree === true || !(Number(d.price) > 0);
    var hasAccess = d.hasAccess === true || isFree;
    var target = '/drops/' + encodeURIComponent(d.slug || d.id);

    if (isFree || hasAccess) {
      setPreviewDrop(d);
      return;
    }

    if (!isAuthenticated) {
      toast.info('Sign in to unlock this Drop');
      navigate(loginPath(target));
      return;
    }

    try {
      var callbackUrl =
        window.location.origin +
        '/drops/' +
        encodeURIComponent(d.slug || d.id) +
        '/success?reference={reference}';
      var result = await startCheckout(d.id, callbackUrl);
      if (!result.success || !result.authorizationUrl) {
        toast.error(result.error || result.message || 'Could not start checkout');
        navigate(target);
        return;
      }
      window.location.href = result.authorizationUrl;
    } catch (err) {
      console.error(err);
      toast.error('Checkout failed. Try again.');
      navigate(target);
    }
  };

  var closeDropMenu = function () {
    setMenuDrop(null);
  };

  var handleEditDrop = function (d) {
    if (!d || !d.id) return;
    setMenuDrop(null);
    navigate('/drops/' + encodeURIComponent(d.id) + '/edit');
  };

  var handleDeleteDrop = async function (d) {
    if (!d || !d.id || deletingId) return;
    var title = d.title || 'this Drop';
    var ok = window.confirm(
      'Delete "' + title + '"?\n\nIt will leave public listings. Buyers who already unlocked it keep access.'
    );
    if (!ok) {
      setMenuDrop(null);
      return;
    }
    setDeletingId(d.id);
    try {
      var result = await deleteDrop(d.id);
      if (!result || !result.success) {
        toast.error((result && (result.message || result.error)) || 'Could not delete Drop');
        setDeletingId(null);
        return;
      }
      setDrops(function (prev) {
        return (prev || []).filter(function (x) {
          return String(x.id) !== String(d.id);
        });
      });
      setMenuDrop(null);
      toast.success(result.message || 'Drop deleted');
    } catch (err) {
      console.error(err);
      toast.error('Could not delete Drop');
    } finally {
      setDeletingId(null);
    }
  };

  var handleShare = async function () {
    var h = displayUsername(
      (profileUser && profileUser.username) ||
        (profileUser && profileUser.id) ||
        routeUsername
    );
    var path = '/profile/' + encodeURIComponent(h);
    var url = window.location.origin + path;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        toast.success('Profile link copied');
        return;
      }
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast.success('Profile link copied');
    } catch (e) {
      toast.error('Could not copy link');
    }
  };

  var handleLogout = function () {
    logout();
    navigate('/home');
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

  if (!ownerCanDrops) {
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
  var profileUrl = 'https://kre8.ng/profile/' + encodeURIComponent(handle);
  var bio = String(profileUser.bio || '').trim();
  var metaDesc =
    bio.slice(0, 155) ||
    displayName + ' (@' + handle + ') on KRE8 — Drops, portfolio and creator profile.';

  return (
    <div className="cp-page">
      <Helmet>
        <title>{displayName + ' (@' + handle + ') · KRE8'}</title>
        <meta name="description" content={metaDesc} />
        <link rel="canonical" href={profileUrl} />
        <meta property="og:type" content="profile" />
        <meta property="og:title" content={displayName + ' · KRE8'} />
        <meta property="og:description" content={metaDesc} />
        <meta property="og:url" content={profileUrl} />
        <meta property="og:site_name" content="KRE8" />
        {profileUser.profilePicture ? (
          <meta property="og:image" content={profileUser.profilePicture} />
        ) : null}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={displayName + ' · KRE8'} />
        <meta name="twitter:description" content={metaDesc} />
        {profileUser.profilePicture ? (
          <meta name="twitter:image" content={profileUser.profilePicture} />
        ) : null}
      </Helmet>

      <div className="cp-main">
        <header className="cp-hd">
          <div className="cp-av" aria-hidden={!profileUser.profilePicture}>
            {profileUser.profilePicture ? (
              <img src={profileUser.profilePicture} alt="" />
            ) : (
              <span>{(displayName || '?')[0].toUpperCase()}</span>
            )}
          </div>
          <div className="cp-nm">
            <h1 className="cp-un">{displayName}</h1>
            <p className="cp-hu">@{handle}</p>
          </div>
          <div className="cp-act">
            {isCurrentUser ? (
              <button type="button" className="cp-bt" onClick={function () { setIsEditOpen(true); }}>
                Edit profile
              </button>
            ) : null}
            {isCurrentUser && dropsAccess ? (
              <Link to="/drops/create" className="cp-bt cp-bt--p">
                <IconPlus /> Create Drop
              </Link>
            ) : null}
            <button type="button" className={'cp-bt' + (isCurrentUser ? ' cp-bt--ic' : '')} onClick={handleShare} aria-label="Share profile">
              <IconShare /> {!isCurrentUser && 'Share'}
            </button>
          </div>
          <div className="cp-stats" role="list" aria-label="Profile stats">
            <div className="cp-stat" role="listitem">
              <b>{profileStats.drops}</b>
              <span className="cp-stat-label">Drops</span>
            </div>
            <div className="cp-stat" role="listitem">
              <b>{profileStats.views}</b>
              <span className="cp-stat-label">Views</span>
            </div>
            <div className="cp-stat" role="listitem">
              <b>{profileStats.likes}</b>
              <span className="cp-stat-label">Likes</span>
            </div>
          </div>
          <div className="cp-id">
            <ProfileRoleBadges profileUser={profileUser} viewer={currentUser} />
            {profileUser.bio ? <p className="cp-bio">{profileUser.bio}</p> : null}
            {profileUser.location ? (
              <p className="cp-lc">
                <IconPin /> {profileUser.location}
              </p>
            ) : null}
          </div>
        </header>

        <div className="cp-tabs" role="tablist">
          <button
            type="button"
            className="cp-tab"
            role="tab"
            aria-selected={tab === 'drops'}
            onClick={function () { setTab('drops'); }}
          >
            Drops
          </button>
          {showLibraryTab ? (
            <button
              type="button"
              className="cp-tab"
              role="tab"
              aria-selected={tab === 'library'}
              onClick={function () { setTab('library'); }}
            >
              Library
            </button>
          ) : null}
        </div>

        {tab === 'drops' ? (
          <div className="cp-sf">
            {dropsLoading ? (
              <div className="cp-loading">Loading drops...</div>
            ) : drops.length === 0 ? (
              <div className="cp-em">
                <h3>No drops yet</h3>
                <p>{isCurrentUser ? 'Your first Drop will show up here. Share a video, a design pack or a sound.' : 'Nothing is live right now. Check back soon.'}</p>
                {isCurrentUser ? (
                  <Link to="/drops/create" className="cp-bt cp-bt--p">
                    <IconPlus /> Create Drop
                  </Link>
                ) : null}
              </div>
            ) : (
              <div className="cp-gr">
                {drops.map(function (d) {
                  var isFree = d.isFree === true || !(Number(d.price) > 0);
                  var locked = isPaidLocked(d, { viewerOwns: isCurrentUser });
                  var menuOpen = menuDrop && String(menuDrop.id) === String(d.id);
                  return (
                    <div
                      key={d.id}
                      className={
                        'cp-ce' +
                        (locked ? ' cp-ce--locked' : '') +
                        (menuOpen ? ' cp-ce--menu-open' : '')
                      }
                      onClick={function (e) {
                        e.stopPropagation();
                        openDropFromProfile(d);
                      }}
                      role="button"
                      tabIndex={0}
                      aria-haspopup={isCurrentUser ? 'menu' : undefined}
                      aria-expanded={isCurrentUser ? !!menuOpen : undefined}
                      onKeyDown={function (e) {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openDropFromProfile(d);
                        }
                        if (e.key === 'Escape' && menuOpen) {
                          e.preventDefault();
                          closeDropMenu();
                        }
                      }}
                    >
                      <DropThumb drop={d} viewerOwns={isCurrentUser} />
                      {!isFree && (
                        <span className="cp-bd cp-bd--pr">{formatDropPrice(d.price)}</span>
                      )}
                      {menuOpen ? (
                        <div
                          className="cp-drop-menu"
                          role="menu"
                          onClick={function (e) {
                            e.stopPropagation();
                          }}
                        >
                          <button
                            type="button"
                            className="cp-drop-menu-item"
                            role="menuitem"
                            onClick={function () {
                              handleEditDrop(d);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="cp-drop-menu-item cp-drop-menu-item--danger"
                            role="menuitem"
                            disabled={deletingId === d.id}
                            onClick={function () {
                              handleDeleteDrop(d);
                            }}
                          >
                            {deletingId === d.id ? 'Deleting…' : 'Delete'}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {tab === 'library' && showLibraryTab ? (
          <div className="cp-sf">
            <p className="cp-lh">Claimed and purchased · only you can see this</p>
            {libraryLoading ? (
              <div className="cp-loading">Loading library...</div>
            ) : libraryItems.length === 0 ? (
              <div className="cp-em">
                <h3>Library is empty</h3>
                <Link to="/home" className="cp-bt">
                  Browse Drops
                </Link>
              </div>
            ) : (
              libraryItems.map(function (item) {
                var drop = item.drop || item;
                var status = item.status || (item.isPurchased ? 'Purchased' : 'Claimed');
                var date = drop.createdAt
                  ? new Date(drop.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
                  : '';
                var dropHandle = displayUsername(
                  (drop.creator && drop.creator.username) || (profileUser && profileUser.username)
                );
                return (
                  <Link
                    key={item.id || drop.id}
                    to={'/home?focus=' + encodeURIComponent(drop.id || drop.slug || '')}
                    className="cp-rw"
                  >
                    <div className="cp-th">
                      <DropThumb drop={drop} viewerOwns />
                    </div>
                    <div className="cp-ri">
                      <b>{drop.title || 'Drop'}</b>
                      <span>
                        <span className={'cp-sx' + (status === 'Purchased' ? ' cp-sx--pu' : '')}>{status}</span>
                        {date ? ' · ' + date : ''}
                        {dropHandle ? ' · @' + dropHandle : ''}
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        ) : null}

        {isCurrentUser ? (
          <div className="cp-logout">
            <button type="button" className="cp-bt cp-bt--logout" onClick={handleLogout}>
              Log out
            </button>
          </div>
        ) : null}
      </div>

      {menuDrop ? (
        <div className="cp-drop-menu-backdrop" aria-hidden onClick={closeDropMenu} />
      ) : null}

      {isEditOpen ? (
        <EditProfileModal
          isOpen={isEditOpen}
          onClose={function () {
            setIsEditOpen(false);
          }}
          user={profileUser}
          onProfileUpdate={function (updated) {
            setProfileUser(function (u) {
              return Object.assign({}, u, updated);
            });
          }}
        />
      ) : null}

      {previewDrop ? (
        <DropPreviewModal
          drop={previewDrop}
          onClose={function () {
            setPreviewDrop(null);
          }}
        />
      ) : null}
    </div>
  );
};

export default Profile;
