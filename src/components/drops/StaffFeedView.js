import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaHome,
  FaPlus,
  FaHeart,
  FaRegHeart,
  FaShare,
  FaWallet,
  FaChevronRight,
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { FEED_TABS } from '../../utils/feedClassify';
import { initials, isFreeDrop, FeedMediaCard, resolveImagePoster } from './HomeFeedMedia';
import {
  trackDropInteraction,
  likeDrop,
  unlikeDrop,
  startCheckout,
  fetchEarnings,
} from '../../utils/dropsApi';
import { loginPath } from '../../utils/authRedirect';
import { formatNaira } from '../../utils/money';
import { prefetchFeedWindow } from '../../utils/prefetchStreamTicket';
import FormatChoiceSheet from './FormatChoiceSheet';
import './HomeFeedLike.css';
import '../../pages/tt-search-tab.css';

function trackQuiet(payload) {
  trackDropInteraction(payload).catch(function () {});
}

function FeedSkeletonCard() {
  return (
    <div className="tt-post-wrap" aria-hidden>
      <article className="tt-post tt-post--skel">
        <div className="tt-post-media tt-skel-media" />
        <div className="tt-post-overlay">
          <div className="tt-skel-line tt-skel-line--av" />
          <div className="tt-skel-line tt-skel-line--title" />
          <div className="tt-skel-line tt-skel-line--body" />
        </div>
      </article>
    </div>
  );
}

const FeedPost = React.memo(function FeedPost({ drop, user, navigate, mediaActive, ownedIds }) {
  const href = '/home?focus=' + encodeURIComponent(drop.id || drop.slug || '');
  const successPath = '/drops/' + (drop.slug || drop.id) + '/success?reference={reference}';
  const creator = drop.creator || {};
  const profileTo = creator.username
    ? '/profile/' + creator.username
    : creator.id
      ? '/profile/' + creator.id
      : null;

  const free = isFreeDrop(drop);
  const isOwner =
    user &&
    (String(user.id) === String(drop.creatorId) || String(user.id) === String(creator.id));
  const playFull =
    free || !!drop.hasAccess || isOwner || !!(ownedIds && ownedIds.has(String(drop.id)));
  const sold = drop.sold === true;
  const unavailable = sold || drop.status === 'closed' || drop.onSale === false;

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
        } else {
          setLiked(false);
          setLikeCount(function (c) {
            return Math.max(0, c - 1);
          });
        }
      } catch (err) {
        setLiked(false);
        setLikeCount(function (c) {
          return Math.max(0, c - 1);
        });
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

  const [showFormat, setShowFormat] = useState(false);

  const startPaidCheckout = useCallback(
    async function (format) {
      if (free || playFull || isOwner) {
        if (isOwner) toast.info('This is your Drop');
        return;
      }
      if (unavailable) {
        toast.info(sold ? 'Sold' : 'Sale ended');
        return;
      }
      if (checkoutBusyRef.current) return;
      if (!user || !user.id) {
        toast.info('Log in to unlock this Drop');
        navigate(loginPath(href));
        return;
      }
      // Only the chooser passes 'digital'; a tap on the post passes something else
      if (drop.physicalEnabled && format !== 'digital') {
        setShowFormat(true);
        return;
      }
      checkoutBusyRef.current = true;
      try {
        var callbackUrl = window.location.origin + successPath;
        var result = await startCheckout(drop.id, callbackUrl);
        if (!result || !result.success || !result.authorizationUrl) {
          toast.error((result && (result.error || result.message)) || 'Could not start checkout');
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
    [free, playFull, isOwner, sold, unavailable, user, navigate, href, drop.id, drop.slug, drop.physicalEnabled, successPath]
  );

  const openDrop = free ? undefined : startPaidCheckout;

  const onDoubleActivate = useCallback(
    function () {
      if (free) {
        ensureLike();
        return;
      }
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
        toast.info(url);
      } catch (err) {
        toast.error('Could not copy link');
      }
    },
    [drop.id]
  );

  return (
    <article className={'tt-post' + (free ? ' tt-post--free' : ' tt-post--paid') + (sold ? ' tt-post--sold' : '')} data-drop-id={drop.id}>
      {sold ? <span className="tt-sold-badge" aria-label="Sold">Sold</span> : null}
      <div className="tt-post-media">
        {mediaActive ? (
          <FeedMediaCard
            drop={drop}
            free={free}
            playFull={playFull}
            playing
            onOpen={openDrop}
            onDoubleActivate={onDoubleActivate}
          />
        ) : (
          <div className="tt-post-media-placeholder" aria-hidden>
            {placeholderPoster ? (
              <img
                src={placeholderPoster}
                alt=""
                loading="lazy"
                decoding="async"
                className="tt-post-poster"
              />
            ) : null}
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
          className={'tt-like-btn' + (liked ? ' tt-like-btn--on' : '') + (likePop ? ' tt-like-btn--pop' : '')}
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
        {drop.physicalEnabled && !unavailable ? (
          <button
            type="button"
            className="tt-share-btn"
            aria-label="Order framed print"
            title="Order framed print"
            onClick={function (e) {
              e.preventDefault();
              e.stopPropagation();
              navigate('/checkout/physical/' + drop.id);
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '-0.02em' }}>Print</span>
          </button>
        ) : null}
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
              <span className="tt-creator-avatar tt-creator-avatar--fallback">{initials(creator.fullName)}</span>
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
      {showFormat && (
        <FormatChoiceSheet
          drop={drop}
          onClose={function () { setShowFormat(false); }}
          onDigital={function () { startPaidCheckout('digital'); }}
        />
      )}
    </article>
  );
});

function AsideAvatar({ src, name, small }) {
  return (
    <span className={'tt-aside-avatar' + (small ? ' tt-aside-avatar--sm' : '')}>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : initials(name)}
    </span>
  );
}

function useMinWidth(query) {
  const [match, setMatch] = useState(function () {
    return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false;
  });
  useEffect(
    function () {
      if (typeof window === 'undefined' || !window.matchMedia) return undefined;
      var mq = window.matchMedia(query);
      var onChange = function (e) {
        setMatch(e.matches);
      };
      setMatch(mq.matches);
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else mq.addListener(onChange);
      return function () {
        if (mq.removeEventListener) mq.removeEventListener('change', onChange);
        else mq.removeListener(onChange);
      };
    },
    [query]
  );
  return match;
}

const DesktopAside = React.memo(function DesktopAside({ user, drops, go }) {
  const [earnings, setEarnings] = useState(null);
  const showAside = useMinWidth('(min-width: 1180px)');
  useEffect(
    function () {
      if (!user || !showAside) return undefined;
      var cancelled = false;
      fetchEarnings()
        .then(function (res) {
          if (!cancelled && res && res.success) setEarnings(res);
        })
        .catch(function () {});
      return function () {
        cancelled = true;
      };
    },
    [user, showAside]
  );
  const creators = useMemo(
    function () {
      var seen = new Set();
      var out = [];
      (drops || []).forEach(function (drop) {
        var creator = drop.creator || {};
        var key = creator.username || creator.id || drop.creatorId;
        if (!key || seen.has(String(key))) return;
        seen.add(String(key));
        out.push({
          key: String(key),
          username: creator.username,
          id: creator.id || drop.creatorId,
          name: creator.fullName || creator.username || 'Creator',
          avatar: creator.profilePicture,
        });
      });
      return out.slice(0, 4);
    },
    [drops]
  );
  var available = earnings && earnings.balance ? Number(earnings.balance.availableBalance) || 0 : 0;
  var displayName = (user && (user.username || user.fullName)) || 'You';
  return (
    <aside className="tt-aside" aria-label="Account and suggestions">
      <div className="tt-aside-me">
        <AsideAvatar src={user && user.profilePicture} name={user && user.fullName} />
        <div className="tt-aside-me-meta">
          <b>{displayName}</b>
          <small>{(user && user.fullName) || 'KRE8 member'}</small>
        </div>
        <button type="button" className="tt-aside-link" onClick={function () { go('/profile'); }}>
          Profile
        </button>
      </div>
      <div className="tt-aside-wallet">
        <small>Available balance</small>
        <div className="n">{formatNaira(available)}</div>
        <button type="button" onClick={function () { go('/wallet'); }}>
          Withdraw
        </button>
      </div>
      <div className="tt-aside-hd">
        <span>Top creators</span>
        <button type="button" className="tt-aside-link" onClick={function () { go('/browse-creatives'); }}>
          See all
        </button>
      </div>
      {creators.map(function (c) {
        return (
          <button
            key={c.key}
            type="button"
            className="tt-aside-sug"
            onClick={function () {
              go('/profile/' + (c.username || c.id));
            }}
          >
            <AsideAvatar src={c.avatar} name={c.name} small />
            <span className="tt-aside-sug-meta">
              <b>{c.name}</b>
              <span className="t">Posts paid drops</span>
            </span>
            <FaChevronRight className="tt-aside-sug-arrow" aria-hidden />
          </button>
        );
      })}
      <div className="tt-aside-fine">
        <Link to="/about">About</Link> · <Link to="/contact">Help</Link> · <Link to="/privacy">Privacy</Link> ·{' '}
        <Link to="/terms">Terms</Link>
        <br />© {new Date().getFullYear()} KRE8 · Create. Share. Earn.
      </div>
    </aside>
  );
});

export default function StaffFeedView({
  user,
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
  ownedIds,
  onActiveIndex,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const postRefs = useRef([]);

  useEffect(
    function () {
      if (typeof onActiveIndex === 'function') onActiveIndex(activeIndex);
    },
    [activeIndex, onActiveIndex]
  );

  useEffect(
    function () {
      prefetchFeedWindow(visible, activeIndex);
    },
    [visible, activeIndex]
  );

  useEffect(
    function () {
      var root = feedRef && feedRef.current;
      if (!root || !visible || !visible.length) return undefined;
      var nodes = postRefs.current.filter(Boolean);
      if (!nodes.length) return undefined;
      var obs = new IntersectionObserver(
        function (entries) {
          var best = null;
          var bestRatio = 0;
          entries.forEach(function (entry) {
            if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
              bestRatio = entry.intersectionRatio;
              best = entry.target;
            }
          });
          if (!best) return;
          var idx = Number(best.getAttribute('data-index'));
          if (!Number.isNaN(idx)) setActiveIndex(idx);
        },
        { root: root, threshold: [0.35, 0.55, 0.75] }
      );
      nodes.forEach(function (n) {
        obs.observe(n);
      });
      return function () {
        obs.disconnect();
      };
    },
    [feedRef, visible]
  );

  return (
    <>
      <div className="tt-shell">
        <div className="tt-topbar">
          <div className="tt-tabs" role="tablist" aria-label="Feed tabs">
            {FEED_TABS.map(function (t) {
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={'tt-tab' + (tab === t.id ? ' tt-tab--active' : '')}
                  onClick={function () {
                    setTab(t.id);
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="tt-feed" ref={feedRef}>
          {initialLoad && (!visible || !visible.length) ? (
            <>
              <FeedSkeletonCard />
              <FeedSkeletonCard />
            </>
          ) : null}

          {!initialLoad && error && (!visible || !visible.length) ? (
            <div className="tt-empty">
              <p>{error}</p>
              <button
                type="button"
                className="tt-btn tt-btn--primary"
                onClick={function () {
                  window.location.reload();
                }}
              >
                Retry
              </button>
            </div>
          ) : null}

          {!initialLoad && !error && (!visible || !visible.length) ? (
            <div className="tt-empty">
              <p>No drops here yet.</p>
              <button
                type="button"
                className="tt-btn tt-btn--primary"
                onClick={function () {
                  go('/drops/create');
                }}
              >
                Create a Drop
              </button>
            </div>
          ) : null}

          {(visible || []).map(function (drop, index) {
            var mediaActive = index === activeIndex;
            return (
              <div
                key={drop.id}
                ref={function (el) {
                  postRefs.current[index] = el;
                }}
                data-index={index}
                className="tt-post-wrap"
              >
                <FeedPost
                  drop={drop}
                  user={user}
                  navigate={navigate}
                  mediaActive={mediaActive}
                  ownedIds={ownedIds}
                />
              </div>
            );
          })}

          <div ref={sentinelRef} className="tt-sentinel" aria-hidden />
          {loading && !initialLoad && <div className="tt-loading-more">Loading…</div>}
        </div>

        <nav className="tt-bottom" aria-label="Main">
          <button type="button" className="tt-nav-item" onClick={function () { go('/home'); }}>
            <FaHome />
            <span>Home</span>
          </button>
          <button type="button" className="tt-nav-item" onClick={function () { go('/drops/create'); }}>
            <FaPlus />
            <span>Create</span>
          </button>
          <button type="button" className="tt-nav-item" onClick={function () { go('/wallet'); }}>
            <FaWallet />
            <span>Wallet</span>
          </button>
          <button type="button" className="tt-nav-item" onClick={function () { go('/profile'); }}>
            <span className="tt-nav-avatar">{user && user.profilePicture ? <img src={user.profilePicture} alt="" /> : 'Me'}</span>
            <span>You</span>
          </button>
        </nav>
      </div>

      <DesktopAside user={user} drops={drops} go={go} />
    </>
  );
}
