import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaHome, FaPlus, FaHeart, FaRegHeart, FaShare, FaWallet, FaSearch, FaBookmark } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { FEED_TABS } from '../../utils/feedClassify';
import { initials, isFreeDrop, FeedMediaCard, resolveImagePoster } from './HomeFeedMedia';
import { mediaWindowSize, prefersReducedData, preloadVideo } from '../../utils/feedPreload';
import {
  getAssetStreamUrl,
  trackDropInteraction,
  likeDrop,
  unlikeDrop,
  startCheckout,
  claimFreeDrop,
} from '../../utils/dropsApi';
import { loginPath } from '../../utils/authRedirect';
import './HomeFeedLike.css';
import '../../pages/tt-search-tab.css';

function trackQuiet(payload) {
  trackDropInteraction(payload).catch(function () {});
}

const FeedPost = React.memo(function FeedPost({
  drop,
  user,
  navigate,
  mediaActive,
  prefetchMedia,
}) {
  const href = '/home?focus=' + encodeURIComponent(drop.id || drop.slug || '');
  const successPath = '/drops/' + (drop.slug || drop.id) + '/success?reference={reference}';
  const creator = drop.creator || {};
  const profileTo = creator.username
    ? '/profile/' + creator.username
    : creator.id
      ? '/profile/' + creator.id
      : null;

  const free = isFreeDrop(drop);
  const playFull = free || !!drop.hasAccess;
  const isOwner =
    user &&
    (String(user.id) === String(drop.creatorId) ||
      String(user.id) === String(creator.id));

  const [liked, setLiked] = useState(!!drop.likedByMe);
  const [likeCount, setLikeCount] = useState(
    typeof drop.likeCount === 'number'
      ? drop.likeCount
      : drop._count && drop._count.likes
        ? drop._count.likes
        : 0
  );
  const [likeBusy, setLikeBusy] = useState(false);
  const [likePop, setLikePop] = useState(false);
  const popTimerRef = useRef(null);
  const checkoutBusyRef = useRef(false);
  const claimStartedRef = useRef(!!drop.hasAccess);

  const placeholderPoster = resolveImagePoster(drop);

  useEffect(function () {
    return function () {
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  const triggerLikePop = useCallback(function () {
    setLikePop(false);
    window.requestAnimationFrame(function () {
      setLikePop(true);
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
      popTimerRef.current = window.setTimeout(function () {
        setLikePop(false);
      }, 700);
    });
  }, []);

  const ensureLike = useCallback(
    async function () {
      if (!drop.id || liked || likeBusy) return;
      setLikeBusy(true);
      setLiked(true);
      setLikeCount(function (c) {
        return Math.max(0, c + 1);
      });
      triggerLikePop();
      try {
        var res = await likeDrop(drop.id);
        if (res && res.success) {
          if (typeof res.likeCount === 'number') setLikeCount(res.likeCount);
          if (typeof res.liked === 'boolean') setLiked(res.liked);
        }
      } catch (err) {
        /* keep optimistic like */
      }
      setLikeBusy(false);
    },
    [drop.id, liked, likeBusy, triggerLikePop]
  );

  const onToggleLike = useCallback(
    async function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (likeBusy || !drop.id) return;
      setLikeBusy(true);
      var wasLiked = liked;
      setLiked(!wasLiked);
      setLikeCount(function (c) {
        return Math.max(0, c + (wasLiked ? -1 : 1));
      });
      if (!wasLiked) triggerLikePop();
      try {
        var res = wasLiked ? await unlikeDrop(drop.id) : await likeDrop(drop.id);
        if (res && res.success) {
          if (typeof res.likeCount === 'number') setLikeCount(res.likeCount);
          if (typeof res.liked === 'boolean') setLiked(res.liked);
        } else {
          setLiked(wasLiked);
          setLikeCount(function (c) {
            return Math.max(0, c + (wasLiked ? 1 : -1));
          });
        }
      } catch (err) {
        setLiked(wasLiked);
        setLikeCount(function (c) {
          return Math.max(0, c + (wasLiked ? 1 : -1));
        });
      }
      setLikeBusy(false);
    },
    [drop.id, liked, likeBusy, triggerLikePop]
  );

  const startPaidCheckout = useCallback(
    async function () {
      if (free || playFull || isOwner) {
        if (isOwner) toast.info('This is your Drop');
        return;
      }
      if (checkoutBusyRef.current) return;
      if (!user || !user.id) {
        toast.info('Log in to unlock this Drop');
        navigate(loginPath(href));
        return;
      }
      checkoutBusyRef.current = true;
      try {
        var callbackUrl = window.location.origin + successPath;
        var result = await startCheckout(drop.id, callbackUrl);
        if (!result || !result.success || !result.authorizationUrl) {
          toast.error(
            (result && (result.error || result.message)) || 'Could not start checkout'
          );
          checkoutBusyRef.current = false;
          return;
        }
        window.location.href = result.authorizationUrl;
      } catch (err) {
        console.error(err);
        toast.error('Checkout failed. Try again.');
        checkoutBusyRef.current = false;
      }
    },
    [free, playFull, isOwner, user, navigate, href, drop.id, successPath]
  );

  useEffect(function () {
    if (!mediaActive || !free || !drop.id || isOwner || claimStartedRef.current) return;
    if (!user || !user.id) return;
    claimStartedRef.current = true;
    claimFreeDrop(drop.id).catch(function () {
      claimStartedRef.current = false;
    });
  }, [mediaActive, free, drop.id, isOwner, user]);

  const openDrop = free ? undefined : startPaidCheckout;

  const onDoubleActivate = useCallback(
    function () {
      ensureLike();
      if (free) return;
      if (playFull || isOwner) return;
      startPaidCheckout();
    },
    [ensureLike, free, playFull, isOwner, startPaidCheckout]
  );

  const onProfileClick = useCallback(
    function () {
      if (!drop.id) return;
      trackQuiet({
        dropId: drop.id,
        eventType: 'profile_visit',
        idempotencyKey: 'pv-' + drop.id + '-' + Math.floor(Date.now() / 60000),
      });
    },
    [drop.id]
  );

  const onShare = useCallback(
    async function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!drop.id) return;
      var url = window.location.origin + '/home?focus=' + encodeURIComponent(drop.id);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
          toast.success('Link copied');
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
        toast.success('Link copied');
      } catch (err) {
        toast.error('Could not copy link');
      }
    },
    [drop.id]
  );

  return (
    <article className={'tt-post' + (free ? ' tt-post--free' : ' tt-post--paid')} data-drop-id={drop.id}>
      <div className="tt-post-media">
        {mediaActive ? (
          <FeedMediaCard
            drop={drop}
            free={free}
            playFull={playFull}
            onOpen={openDrop}
            onDoubleActivate={onDoubleActivate}
          />
        ) : (
          <div className="tt-post-media-placeholder" aria-hidden>
            {placeholderPoster ? (
              <img
                src={placeholderPoster}
                alt=""
                loading={prefetchMedia ? 'eager' : 'lazy'}
                decoding="async"
                className="tt-post-poster"
              />
            ) : null}
            {prefetchMedia ? <StreamWarmer drop={drop} free={free} playFull={playFull} /> : null}
          </div>
        )}
      </div>

      {likePop && (
        <div className="tt-like-burst" aria-hidden>
          <FaHeart className="tt-like-burst-icon" />
        </div>
      )}

      <div className="tt-side-actions">
        <button
          type="button"
          className={
            'tt-like-btn' +
            (liked ? ' tt-like-btn--on' : '') +
            (likePop ? ' tt-like-btn--pop' : '')
          }
          aria-label={liked ? 'Unlike' : 'Like'}
          aria-pressed={liked}
          disabled={likeBusy}
          onClick={onToggleLike}
        >
          {liked ? <FaHeart aria-hidden /> : <FaRegHeart aria-hidden />}
          <span className="tt-like-count">{likeCount > 0 ? likeCount : 'Like'}</span>
        </button>
        <button type="button" className="tt-share-btn" aria-label="Share" onClick={onShare}>
          <FaShare aria-hidden />
        </button>
      </div>

      <div className="tt-post-overlay">
        {profileTo ? (
          <Link to={profileTo} className="tt-creator" onClick={onProfileClick}>
            {creator.profilePicture ? (
              <img
                src={creator.profilePicture}
                alt=""
                className="tt-creator-avatar"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <span className="tt-creator-avatar tt-creator-avatar--fallback">
                {initials(creator.fullName)}
              </span>
            )}
            <div className="tt-creator-meta">
              <span className="tt-creator-name">
                {creator.username ? creator.username : creator.fullName || 'Creator'}
              </span>
            </div>
          </Link>
        ) : (
          <div className="tt-creator">
            <span className="tt-creator-avatar tt-creator-avatar--fallback">?</span>
            <div className="tt-creator-meta">
              <span className="tt-creator-name">Creator</span>
            </div>
          </div>
        )}

        <div className="tt-caption">
          <span className="tt-caption-title">{drop.title}</span>
          {drop.description && (
            <p className="tt-caption-body">
              {drop.description.length > 110
                ? drop.description.slice(0, 110).trim() + '…'
                : drop.description}
            </p>
          )}
        </div>
      </div>
    </article>
  );
});

function StreamWarmer({ drop, free, playFull }) {
  useEffect(
    function () {
      if (prefersReducedData()) return undefined;
      var primary = drop && drop.primaryContent;
      if (!primary || !primary.id) return undefined;
      if (primary.mediaKind !== 'video' && primary.mediaKind !== 'audio') return undefined;
      if (!(free || playFull || primary.mediaKind === 'video' || primary.mediaKind === 'audio'))
        return undefined;

      getAssetStreamUrl(drop.id, primary.id)
        .then(function (data) {
          if (data && data.success && data.url && primary.mediaKind === 'video') {
            preloadVideo(data.url);
          }
        })
        .catch(function () {});

      return function () {};
    },
    [drop, free, playFull]
  );
  return null;
}

const StaffFeedView = React.memo(function StaffFeedView({
  user,
  isAdmin,
  tab,
  setTab,
  visible,
  drops,
  initialLoad,
  error,
  loading,
  feedRef,
  sentinelRef,
  go,
  navigate,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [windowSize, setWindowSize] = useState(function () {
    return mediaWindowSize();
  });
  const postRefs = useRef([]);
  const activeIndexRef = useRef(0);
  const impressedRef = useRef(new Set());
  const qualifiedRef = useRef(new Set());
  const dwellTimerRef = useRef(null);

  useEffect(function () {
    setWindowSize(mediaWindowSize());
  }, [visible.length]);

  const setPostRef = useCallback(function (index) {
    return function (el) {
      postRefs.current[index] = el;
    };
  }, []);

  useEffect(function () {
    activeIndexRef.current = 0;
    setActiveIndex(0);
    postRefs.current = [];
  }, [tab]);

  useEffect(
    function () {
      var drop = visible[activeIndex];
      if (!drop || !drop.id) return undefined;

      if (!impressedRef.current.has(drop.id)) {
        impressedRef.current.add(drop.id);
        trackQuiet({
          dropId: drop.id,
          eventType: 'impression',
          idempotencyKey: 'imp-' + drop.id,
        });
      }

      if (dwellTimerRef.current) {
        window.clearTimeout(dwellTimerRef.current);
      }
      dwellTimerRef.current = window.setTimeout(function () {
        if (qualifiedRef.current.has(drop.id)) return;
        if (activeIndexRef.current !== activeIndex) return;
        qualifiedRef.current.add(drop.id);
        trackQuiet({
          dropId: drop.id,
          eventType: 'qualified_view',
          watchSeconds: 3,
          idempotencyKey: 'qv-' + drop.id,
        });
      }, 3000);

      return function () {
        if (dwellTimerRef.current) {
          window.clearTimeout(dwellTimerRef.current);
          dwellTimerRef.current = null;
        }
      };
    },
    [activeIndex, visible]
  );

  useEffect(function () {
    var root = feedRef && feedRef.current;
    if (!root || !visible.length) return undefined;

    var ratios = {};
    var obs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var idx = Number(entry.target.getAttribute('data-index'));
          if (!Number.isFinite(idx)) return;
          ratios[idx] = entry.isIntersecting ? entry.intersectionRatio : 0;
        });
        var best = activeIndexRef.current;
        var bestRatio = ratios[best] || 0;
        Object.keys(ratios).forEach(function (k) {
          var i = Number(k);
          if (ratios[i] > bestRatio) {
            bestRatio = ratios[i];
            best = i;
          }
        });
        if (best !== activeIndexRef.current && bestRatio >= 0.4) {
          var prev = visible[activeIndexRef.current];
          if (prev && prev.id && !qualifiedRef.current.has(prev.id)) {
            trackQuiet({
              dropId: prev.id,
              eventType: 'skip',
              idempotencyKey: 'skip-' + prev.id,
            });
          }
          activeIndexRef.current = best;
          setActiveIndex(best);
        }
      },
      { root: root, threshold: [0.4, 0.55, 0.7, 0.85] }
    );

    postRefs.current.forEach(function (el) {
      if (el) obs.observe(el);
    });

    return function () {
      obs.disconnect();
    };
  }, [visible, feedRef, tab]);

  return (
    <div className="tt-shell">
      <div className="tt-topbar">
        <nav className="tt-tabs" aria-label="Home sections">
          {FEED_TABS.map(function (t) {
            return (
              <button
                key={t.id}
                type="button"
                className={'tt-tab' + (tab === t.id ? ' tt-tab--active' : '')}
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={function () {
                  setTab(t.id);
                  if (feedRef.current) feedRef.current.scrollTop = 0;
                }}
              >
                {t.label}
              </button>
            );
          })}
          <button
            type="button"
            className="tt-tab tt-tab--search"
            aria-label="Browse creatives"
            title="Browse creatives"
            onClick={function () {
              go('/browse-creatives');
            }}
          >
            <FaSearch aria-hidden />
          </button>
        </nav>
      </div>

      <div className="tt-feed" ref={feedRef}>
        {initialLoad && <div className="tt-empty">Loading feed…</div>}

        {!initialLoad && error && drops.length === 0 && (
          <div className="tt-empty">
            <p style={{ color: '#f87171' }}>{error}</p>
          </div>
        )}

        {!initialLoad && !error && drops.length === 0 && (
          <div className="tt-empty">
            <p>No Drops yet.</p>
            <Link to="/drops/create" className="tt-btn tt-btn--primary">
              Create the first one
            </Link>
          </div>
        )}

        {!initialLoad && drops.length > 0 && visible.length === 0 && (
          <div className="tt-empty">
            <p>
              {tab === 'resources'
                ? 'No resource Drops yet.'
                : 'Nothing to show here yet.'}
            </p>
            <button type="button" className="tt-btn" onClick={function () { setTab('for-you'); }}>
              Back to For you
            </button>
          </div>
        )}

        {visible.map(function (drop, index) {
          var mediaActive = Math.abs(index - activeIndex) <= windowSize;
          var prefetchMedia =
            !mediaActive && index === activeIndex + 1 && !prefersReducedData();
          return (
            <div
              key={drop.id}
              ref={setPostRef(index)}
              data-index={index}
              className="tt-post-wrap"
            >
              <FeedPost
                drop={drop}
                user={user}
                navigate={navigate}
                mediaActive={mediaActive}
                prefetchMedia={prefetchMedia}
              />
            </div>
          );
        })}

        <div ref={sentinelRef} className="tt-sentinel" aria-hidden />
        {loading && !initialLoad && <div className="tt-loading-more">Loading more…</div>}
      </div>

      <nav className="tt-bottom-nav" aria-label="Main">
        <button type="button" className="tt-nav-item tt-nav-item--active" aria-current="page">
          <FaHome className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Home</span>
        </button>
        <button
          type="button"
          className="tt-nav-item"
          onClick={function () { go('/drops/create'); }}
          aria-label="Create Drop"
        >
          <FaPlus className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Create</span>
        </button>
        <button
          type="button"
          className="tt-nav-item"
          onClick={function () { go('/library'); }}
          aria-label="Library"
        >
          <FaBookmark className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Library</span>
        </button>
        <button
          type="button"
          className="tt-nav-item"
          onClick={function () { go('/wallet'); }}
          aria-label="Wallet"
        >
          <FaWallet className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Wallet</span>
        </button>
        <button type="button" className="tt-nav-item" onClick={function () { go('/profile'); }}>
          <span className="tt-nav-avatar" aria-hidden>
            {user && user.profilePicture ? (
              <img src={user.profilePicture} alt="" />
            ) : (
              <span className="tt-nav-avatar-fallback">{initials(user && user.fullName)}</span>
            )}
          </span>
          <span className="tt-nav-label">Profile</span>
        </button>
      </nav>
    </div>
  );
});

export default StaffFeedView;
