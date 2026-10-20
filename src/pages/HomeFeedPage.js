import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaHome, FaBook, FaCog, FaTimes, FaPlus } from 'react-icons/fa';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from '../components/drops/DropMediaPreview';
import DropPhotoCarousel from '../components/drops/DropPhotoCarousel';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import { fetchDrops, getAssetStreamUrl, getAssetDownloadUrl } from '../utils/dropsApi';
import { FEED_TABS, filterByTab, isPhotoDrop } from '../utils/feedClassify';
import './drops/drops-shared.css';
import './HomeFeedPage.css';

const PAGE_SIZE = 24;

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isFreeDrop(drop) {
  return drop?.isFree === true || !(Number(drop?.price) > 0);
}

function resolveImagePoster(drop) {
  const cover = drop.coverImage || '';
  if (cover && !isAudioUrl(cover) && !isVideoUrl(cover)) return cover;
  return '';
}

function isVideoDrop(drop) {
  if (isPhotoDrop(drop)) return false;
  const primary = drop.primaryContent;
  if (primary?.mediaKind === 'video') return true;
  if (isVideoUrl(drop.coverImage || '')) return true;
  if (isVideoUrl(drop.previewUrl || '')) return true;
  return false;
}

function isAudioDrop(drop) {
  if (isPhotoDrop(drop)) return false;
  const primary = drop.primaryContent;
  if (primary?.mediaKind === 'audio') return true;
  if (isAudioUrl(drop.coverImage || '')) return true;
  if (isAudioUrl(drop.previewUrl || '')) return true;
  return false;
}

function resolvePublicVideoSrc(drop) {
  const cover = drop.coverImage || '';
  const preview = drop.previewUrl || '';
  if (isVideoUrl(cover)) return cover;
  if (isVideoUrl(preview)) return preview;
  return '';
}

function photoAssetList(drop) {
  if (Array.isArray(drop.photos) && drop.photos.length) return drop.photos;
  return (drop.assets || []).filter(
    (a) =>
      (a.contentType && String(a.contentType).startsWith('image/')) ||
      /\.(jpe?g|png|gif|webp|avif)$/i.test(a.fileName || '')
  );
}

function PhotoFeedCard({ drop, free, playFull, onOpen }) {
  const [urls, setUrls] = useState([]);
  const [lockedCount, setLockedCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const assets = photoAssetList(drop);
    const canSeeAll = free || playFull;

    (async () => {
      const resolved = [];
      if (canSeeAll && assets.length) {
        for (const a of assets) {
          try {
            const dl = await getAssetDownloadUrl(drop.id, a.id);
            if (dl?.success && dl.url) resolved.push(dl.url);
          } catch {
            /* skip */
          }
        }
      }
      if (!resolved.length && drop.coverImage && !isVideoUrl(drop.coverImage) && !isAudioUrl(drop.coverImage)) {
        resolved.push(drop.coverImage);
      }
      if (!cancelled) {
        setUrls(resolved);
        setLockedCount(canSeeAll ? 0 : Math.max(0, assets.length - resolved.length));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [drop, free, playFull]);

  if (!urls.length) {
    return <div className="tt-post-media-loading" aria-hidden />;
  }

  return (
    <DropPhotoCarousel
      images={urls}
      alt={drop.title}
      aspect="reel"
      onOpen={onOpen}
      lockedCount={lockedCount}
    />
  );
}

function FeedMediaCard({ drop, free, playFull, onOpen }) {
  const [streamSrc, setStreamSrc] = useState('');
  const [streamKind, setStreamKind] = useState(null);
  const [streamTried, setStreamTried] = useState(false);

  const primary = drop.primaryContent;
  const photoDrop = isPhotoDrop(drop);
  const videoDrop = isVideoDrop(drop);
  const audioDrop = isAudioDrop(drop);
  const openHandler = free ? undefined : onOpen;

  const wantsStream =
    !photoDrop &&
    primary?.id &&
    ((videoDrop && primary.mediaKind === 'video') ||
      (free && audioDrop && primary.mediaKind === 'audio'));

  useEffect(() => {
    let cancelled = false;
    setStreamSrc('');
    setStreamKind(null);
    setStreamTried(false);

    if (!wantsStream || !primary?.id) {
      setStreamTried(true);
      return undefined;
    }

    getAssetStreamUrl(drop.id, primary.id)
      .then((data) => {
        if (cancelled) return;
        if (data?.success && data.url) {
          setStreamSrc(data.url);
          setStreamKind(data.mediaKind || primary.mediaKind);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setStreamTried(true);
      });

    return () => {
      cancelled = true;
    };
  }, [wantsStream, drop.id, primary?.id, primary?.mediaKind]);

  if (photoDrop) {
    return <PhotoFeedCard drop={drop} free={free} playFull={playFull} onOpen={openHandler} />;
  }

  if (videoDrop) {
    const videoSrc = streamSrc || (streamTried ? resolvePublicVideoSrc(drop) : '');
    if (!videoSrc && !streamTried) {
      return <div className="tt-post-media-loading" aria-hidden />;
    }
    if (!videoSrc) {
      return (
        <DropMediaPreview
          src=""
          poster=""
          mediaKind="video"
          alt={drop.title}
          price={drop.price}
          hasAccess={playFull}
          aspect="reel"
          onMediaClick={openHandler}
          onUnlockClick={openHandler}
        />
      );
    }

    return (
      <DropMediaPreview
        src={videoSrc}
        poster=""
        mediaKind="video"
        alt={drop.title}
        price={drop.price}
        hasAccess={playFull}
        autoplayFull={free || playFull}
        aspect="reel"
        onMediaClick={openHandler}
        onUnlockClick={openHandler}
      />
    );
  }

  if (streamSrc && streamKind === 'audio') {
    return (
      <DropMediaPreview
        src={streamSrc}
        poster={free ? '' : resolveImagePoster(drop)}
        mediaKind="audio"
        alt={drop.title}
        price={drop.price}
        hasAccess
        autoplayFull
        aspect="reel"
        onMediaClick={openHandler}
        onUnlockClick={openHandler}
      />
    );
  }

  const cover = drop.coverImage || drop.previewUrl || '';
  let mediaKind;
  if (isAudioUrl(cover)) mediaKind = 'audio';
  else if (isVideoUrl(cover)) mediaKind = 'video';

  return (
    <DropMediaPreview
      src={cover}
      poster={mediaKind === 'video' || free ? '' : resolveImagePoster(drop)}
      mediaKind={mediaKind}
      alt={drop.title}
      price={drop.price}
      hasAccess={playFull}
      autoplayFull={free}
      aspect="reel"
      onMediaClick={openHandler}
      onUnlockClick={openHandler}
    />
  );
}

const HomeFeedPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, logout } = useUser();
  const dropsUser = canAccessDrops(user);
  const isAdmin =
    user &&
    (['admin', 'super_admin'].includes(user.userType) ||
      user.role === 'admin' ||
      user.role === 'super_admin');

  const [tab, setTab] = useState('for-you');
  const [drops, setDrops] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const sentinelRef = useRef(null);
  const feedRef = useRef(null);
  const loadingRef = useRef(false);
  const wheelLockRef = useRef(false);

  useEffect(() => {
    if (!dropsUser || !isAuthenticated) return undefined;
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, [dropsUser, isAuthenticated]);

  useEffect(() => {
    const el = feedRef.current;
    if (!el || !dropsUser) return undefined;

    const onWheel = (e) => {
      if (e.target.closest && e.target.closest('[data-horizontal-scroll]')) return;
      if (wheelLockRef.current) {
        e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaY) < 6) return;
      e.preventDefault();
      wheelLockRef.current = true;
      const h = el.clientHeight || window.innerHeight;
      const current = Math.round(el.scrollTop / h);
      const dir = e.deltaY > 0 ? 1 : -1;
      const nextIndex = Math.max(0, current + dir);
      el.scrollTo({ top: nextIndex * h, behavior: 'smooth' });
      window.setTimeout(() => {
        wheelLockRef.current = false;
      }, 520);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [dropsUser, drops.length, tab]);

  const loadPage = useCallback(async (pageNum, append) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const data = await fetchDrops({ page: pageNum, limit: PAGE_SIZE });
      if (!data.success) {
        setError(data.message || 'Could not load feed');
        setHasMore(false);
        return;
      }
      const batch = data.drops || [];
      setDrops((prev) => (append ? [...prev, ...batch] : batch));

      const more =
        batch.length >= PAGE_SIZE &&
        (data.pagination?.totalPages
          ? pageNum < data.pagination.totalPages
          : data.totalPages
            ? pageNum < data.totalPages
            : batch.length === PAGE_SIZE);
      setHasMore(more);
    } catch (e) {
      console.error(e);
      setError('Network error loading feed');
      setHasMore(false);
    } finally {
      loadingRef.current = false;
      setLoading(false);
      setInitialLoad(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !dropsUser) {
      setInitialLoad(false);
      return;
    }
    setDrops([]);
    setPage(1);
    setHasMore(true);
    loadPage(1, false);
  }, [authLoading, isAuthenticated, dropsUser, loadPage]);

  useEffect(() => {
    if (!dropsUser || !hasMore || initialLoad) return;
    const el = sentinelRef.current;
    if (!el) return;

    const root = feedRef.current;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loadingRef.current) {
          const next = page + 1;
          setPage(next);
          loadPage(next, true);
        }
      },
      { root: root || null, rootMargin: '200px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [dropsUser, hasMore, page, initialLoad, loadPage]);

  const visible = useMemo(() => filterByTab(drops, tab), [drops, tab]);

  const go = (path) => {
    setSettingsOpen(false);
    navigate(path);
  };

  if (authLoading) {
    return (
      <div className="home-feed-page">
        <div className="tt-empty">Loading…</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="home-feed-page">
        <div className="tt-gate">
          <h1 className="drops-headline">Sign in to open your feed</h1>
          <p className="drops-lead">Your home is where new Drops land.</p>
          <Link to="/auth?mode=login" className="drops-btn drops-btn-primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (!dropsUser) {
    return (
      <div className="home-feed-page">
        <Helmet>
          <title>Home</title>
        </Helmet>
        <div className="tt-gate">
          <h1 className="drops-headline">
            Feed is in
            <br />
            <span className="drops-headline-highlight">staff pilot</span>
          </h1>
          <p className="drops-lead">
            We’re testing Drops with staff first. Creative accounts will get the feed in a later open.
          </p>
          <Link to="/profile" className="drops-btn drops-btn-primary">
            Go to profile
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="home-feed-page">
      <Helmet>
        <title>Home</title>
        <meta name="description" content="Your KRE8 feed — For you, Content, and Resources." />
      </Helmet>

      <div className="tt-shell">
        <div className="tt-topbar">
          <nav className="tt-tabs" aria-label="Home sections">
            {FEED_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tt-tab ${tab === t.id ? 'tt-tab--active' : ''}`}
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => {
                  setTab(t.id);
                  if (feedRef.current) feedRef.current.scrollTop = 0;
                }}
              >
                {t.label}
              </button>
            ))}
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
                {tab === 'content'
                  ? 'No content Drops yet.'
                  : tab === 'resources'
                    ? 'No resource Drops yet.'
                    : 'Nothing to show here yet.'}
              </p>
              <button type="button" className="tt-btn" onClick={() => setTab('for-you')}>
                Back to For you
              </button>
            </div>
          )}

          {visible.map((drop) => {
            const href = `/drops/${drop.slug || drop.id}`;
            const creator = drop.creator || {};
            const profileTo = creator.username
              ? `/profile/${creator.username}`
              : creator.id
                ? `/profile/${creator.id}`
                : null;
            const free = isFreeDrop(drop);
            const playFull = free || !!drop.hasAccess;
            const openDrop = free ? undefined : () => navigate(href);

            return (
              <article
                key={drop.id}
                className={`tt-post${free ? ' tt-post--free' : ' tt-post--paid'}`}
              >
                <div className="tt-post-media">
                  <FeedMediaCard drop={drop} free={free} playFull={playFull} onOpen={openDrop} />
                </div>

                <div className="tt-post-overlay">
                  {profileTo ? (
                    <Link to={profileTo} className="tt-creator">
                      {creator.profilePicture ? (
                        <img src={creator.profilePicture} alt="" className="tt-creator-avatar" />
                      ) : (
                        <span className="tt-creator-avatar tt-creator-avatar--fallback">
                          {initials(creator.fullName)}
                        </span>
                      )}
                      <div className="tt-creator-meta">
                        <span className="tt-creator-name">
                          {creator.username ? `@${creator.username}` : creator.fullName || 'Creator'}
                        </span>
                        <span className="tt-creator-cat">{drop.category}</span>
                      </div>
                    </Link>
                  ) : (
                    <div className="tt-creator">
                      <span className="tt-creator-avatar tt-creator-avatar--fallback">?</span>
                      <div className="tt-creator-meta">
                        <span className="tt-creator-name">Creator</span>
                        <span className="tt-creator-cat">{drop.category}</span>
                      </div>
                    </div>
                  )}

                  <div className="tt-caption">
                    {free ? (
                      <span className="tt-caption-title">{drop.title}</span>
                    ) : (
                      <Link to={href} className="tt-caption-title">
                        {drop.title}
                      </Link>
                    )}
                    {drop.description && (
                      <p className="tt-caption-body">
                        {drop.description.length > 110
                          ? `${drop.description.slice(0, 110).trim()}…`
                          : drop.description}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          <div ref={sentinelRef} className="tt-sentinel" aria-hidden />
          {loading && !initialLoad && <div className="tt-loading-more">Loading more…</div>}
        </div>

        <nav className="tt-bottom-nav" aria-label="Main">
          <button
            type="button"
            className="tt-nav-item tt-nav-item--active"
            aria-current="page"
            onClick={() => {
              if (feedRef.current) feedRef.current.scrollTop = 0;
            }}
          >
            <FaHome className="tt-nav-icon" aria-hidden />
            <span className="tt-nav-label">Home</span>
          </button>
          <button type="button" className="tt-nav-item" onClick={() => go('/library')}>
            <FaBook className="tt-nav-icon" aria-hidden />
            <span className="tt-nav-label">Library</span>
          </button>
          <button
            type="button"
            className="tt-nav-item tt-nav-item--create"
            aria-label="Create Drop"
            onClick={() => go('/drops/create')}
          >
            <span className="tt-nav-create" aria-hidden>
              <FaPlus />
            </span>
            <span className="tt-nav-label">Create</span>
          </button>
          <button type="button" className="tt-nav-item" onClick={() => go('/profile')}>
            <span className="tt-nav-avatar" aria-hidden>
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt="" />
              ) : (
                <span className="tt-nav-avatar-fallback">{initials(user?.fullName)}</span>
              )}
            </span>
            <span className="tt-nav-label">Profile</span>
          </button>
          <button
            type="button"
            className={`tt-nav-item${settingsOpen ? ' tt-nav-item--active' : ''}`}
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen((o) => !o)}
          >
            <FaCog className="tt-nav-icon" aria-hidden />
            <span className="tt-nav-label">Settings</span>
          </button>
        </nav>

        {settingsOpen && (
          <>
            <button
              type="button"
              className="tt-settings-backdrop"
              aria-label="Close settings"
              onClick={() => setSettingsOpen(false)}
            />
            <div className="tt-settings-sheet" role="dialog" aria-label="Settings">
              <div className="tt-settings-head">
                <span>Settings</span>
                <button
                  type="button"
                  className="tt-settings-close"
                  aria-label="Close"
                  onClick={() => setSettingsOpen(false)}
                >
                  <FaTimes />
                </button>
              </div>
              <button type="button" className="tt-settings-item" onClick={() => go('/profile')}>
                Edit profile
              </button>
              <button type="button" className="tt-settings-item" onClick={() => go('/my-drops')}>
                My Drops
              </button>
              <button type="button" className="tt-settings-item" onClick={() => go('/wallet')}>
                Wallet
              </button>
              <button type="button" className="tt-settings-item" onClick={() => go('/privacy')}>
                Help
              </button>
              {isAdmin && (
                <button
                  type="button"
                  className="tt-settings-item tt-settings-item--admin"
                  onClick={() => go('/admin/dashboard')}
                >
                  Admin dashboard
                </button>
              )}
              <button
                type="button"
                className="tt-settings-item tt-settings-item--muted"
                onClick={() => {
                  setSettingsOpen(false);
                  logout();
                  navigate('/');
                }}
              >
                Log out
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default HomeFeedPage;
