import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { LuChevronDown } from 'react-icons/lu';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from '../components/drops/DropMediaPreview';
import { useUser } from '../context/UserContext';
import { isStaff } from '../utils/staff';
import { fetchDrops, getAssetStreamUrl } from '../utils/dropsApi';
import { formatDropPrice } from '../utils/money';
import { FEED_TABS, filterByTab } from '../utils/feedClassify';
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

/** Cover art stays visual; playable src comes from full content stream when free. */
function resolveCoverPoster(drop) {
  const cover = drop.coverImage || '';
  if (cover && !isAudioUrl(cover) && !isVideoUrl(cover)) return cover;
  return '';
}

function FeedMediaCard({ drop, free, playFull, onOpen }) {
  const [streamSrc, setStreamSrc] = useState('');
  const [streamKind, setStreamKind] = useState(null);
  const [loadingStream, setLoadingStream] = useState(false);

  const primary = drop.primaryContent;
  const wantsFullContent =
    free &&
    primary &&
    (primary.mediaKind === 'audio' || primary.mediaKind === 'video');

  useEffect(() => {
    let cancelled = false;
    if (!wantsFullContent || !primary?.id) {
      setStreamSrc('');
      setStreamKind(null);
      return undefined;
    }

    setLoadingStream(true);
    getAssetStreamUrl(drop.id, primary.id)
      .then((data) => {
        if (cancelled) return;
        if (data?.success && data.url) {
          setStreamSrc(data.url);
          setStreamKind(data.mediaKind || primary.mediaKind);
        }
      })
      .catch(() => {
        /* keep cover-only */
      })
      .finally(() => {
        if (!cancelled) setLoadingStream(false);
      });

    return () => {
      cancelled = true;
    };
  }, [wantsFullContent, drop.id, primary?.id, primary?.mediaKind]);

  // Prefer full free content stream; never prefer preview for free music/video
  if (streamSrc && streamKind) {
    return (
      <DropMediaPreview
        src={streamSrc}
        poster={resolveCoverPoster(drop)}
        mediaKind={streamKind}
        alt={drop.title}
        price={drop.price}
        hasAccess
        autoplayFull
        aspect="feed"
        onMediaClick={onOpen}
        onUnlockClick={onOpen}
      />
    );
  }

  // Paid teasers / non-media: cover or public preview only
  const cover = drop.coverImage || drop.previewUrl || '';
  let mediaKind;
  if (isAudioUrl(cover)) mediaKind = 'audio';
  else if (isVideoUrl(cover)) mediaKind = 'video';

  return (
    <DropMediaPreview
      src={cover}
      poster={mediaKind === 'audio' ? resolveCoverPoster(drop) : ''}
      mediaKind={mediaKind}
      alt={drop.title}
      price={drop.price}
      hasAccess={playFull}
      autoplayFull={free}
      aspect="feed"
      onMediaClick={onOpen}
      onUnlockClick={onOpen}
    />
  );
}

const HomeFeedPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, logout } = useUser();
  const staff = isStaff(user);
  const isAdmin =
    user &&
    (['admin', 'super_admin'].includes(user.userType) || user.role === 'admin');

  const [tab, setTab] = useState('for-you');
  const [drops, setDrops] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);
  const accountRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
    if (!isAuthenticated || !staff) {
      setInitialLoad(false);
      return;
    }
    setDrops([]);
    setPage(1);
    setHasMore(true);
    loadPage(1, false);
  }, [authLoading, isAuthenticated, staff, loadPage]);

  useEffect(() => {
    if (!staff || !hasMore || initialLoad) return;
    const el = sentinelRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loadingRef.current) {
          const next = page + 1;
          setPage(next);
          loadPage(next, true);
        }
      },
      { rootMargin: '320px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [staff, hasMore, page, initialLoad, loadPage]);

  const visible = useMemo(() => filterByTab(drops, tab), [drops, tab]);

  const accountMenu = isAuthenticated ? (
    <div className="ig-account" ref={accountRef}>
      <button
        type="button"
        className="ig-account-trigger"
        onClick={() => setAccountOpen((o) => !o)}
        aria-expanded={accountOpen}
        aria-haspopup="true"
      >
        {user?.profilePicture ? (
          <img src={user.profilePicture} alt="" className="ig-account-avatar" />
        ) : (
          <span className="ig-account-avatar ig-account-avatar--fallback">
            {initials(user?.fullName)}
          </span>
        )}
        <LuChevronDown className={`ig-account-chevron ${accountOpen ? 'open' : ''}`} aria-hidden />
      </button>
      {accountOpen && (
        <div className="ig-account-dropdown" role="menu">
          <button type="button" className="ig-account-item" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/profile'); }}>Profile</button>
          {staff && (
            <>
              <button type="button" className="ig-account-item" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/my-drops'); }}>My Drops</button>
              <button type="button" className="ig-account-item" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/library'); }}>Library</button>
              <button type="button" className="ig-account-item" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/drops'); }}>All Drops</button>
            </>
          )}
          {isAdmin && (
            <button type="button" className="ig-account-item ig-account-item--admin" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/admin/dashboard'); }}>Admin dashboard</button>
          )}
          <button type="button" className="ig-account-item ig-account-item--muted" role="menuitem" onClick={() => { setAccountOpen(false); logout(); navigate('/'); }}>Log out</button>
        </div>
      )}
    </div>
  ) : null;

  if (authLoading) {
    return (
      <div className="home-feed-page drops-page">
        <div className="ig-shell"><div className="drops-empty">Loading…</div></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="home-feed-page drops-page">
        <div className="ig-shell home-feed-gate">
          <h1 className="drops-headline">Sign in to open your feed</h1>
          <p className="drops-lead">Your home is where new Drops land.</p>
          <Link to="/auth?mode=login" className="drops-btn drops-btn-primary">Log in</Link>
        </div>
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="home-feed-page drops-page">
        <Helmet><title>Home</title></Helmet>
        <div className="ig-shell">
          <div className="ig-topbar ig-topbar--tabs"><div className="ig-tabs-row" />{accountMenu}</div>
          <div className="home-feed-gate">
            <div className="drops-kicker"><div className="drops-kicker-rule" /><span className="drops-kicker-text">Home</span></div>
            <h1 className="drops-headline">Feed is in<br /><span className="drops-headline-highlight">staff pilot</span></h1>
            <p className="drops-lead">We’re testing a Drops-first home feed with the team. You’ll get the full scroll experience soon.</p>
            <Link to="/profile" className="drops-btn drops-btn-primary">Go to profile</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="home-feed-page drops-page">
      <Helmet>
        <title>Home</title>
        <meta name="description" content="Your KRE8 feed — For you, Content, and Resources." />
      </Helmet>

      <div className="ig-shell">
        <div className="ig-topbar ig-topbar--tabs">
          <nav className="ig-tabs-row" aria-label="Home sections">
            {FEED_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`ig-tab ${tab === t.id ? 'ig-tab--active' : ''}`}
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
          {accountMenu}
        </div>

        {initialLoad && <div className="drops-empty">Loading feed…</div>}

        {!initialLoad && error && drops.length === 0 && (
          <div className="drops-empty"><p style={{ color: '#b91c1c' }}>{error}</p></div>
        )}

        {!initialLoad && !error && drops.length === 0 && (
          <div className="drops-empty">
            <p>No Drops yet.</p>
            <Link to="/drops/create" className="drops-btn drops-btn-primary" style={{ marginTop: 12 }}>Create the first one</Link>
          </div>
        )}

        {!initialLoad && drops.length > 0 && visible.length === 0 && (
          <div className="drops-empty">
            <p>
              {tab === 'content'
                ? 'No video or audio Drops in the feed yet.'
                : tab === 'resources'
                  ? 'No resource Drops (packs, courses, templates…) yet.'
                  : 'Nothing to show here yet.'}
            </p>
            <button type="button" className="drops-btn drops-btn-secondary" style={{ marginTop: 12 }} onClick={() => setTab('for-you')}>Back to For you</button>
          </div>
        )}

        {visible.length > 0 && (
          <div className="ig-feed">
            {visible.map((drop) => {
              const href = `/drops/${drop.slug || drop.id}`;
              const creator = drop.creator || {};
              const profileTo = creator.username
                ? `/profile/${creator.username}`
                : creator.id
                  ? `/profile/${creator.id}`
                  : href;
              const sales = drop._count?.purchases ?? 0;
              const openDrop = () => navigate(href);
              const free = isFreeDrop(drop);
              const playFull = free || !!drop.hasAccess;

              return (
                <article key={drop.id} className="ig-post">
                  <header className="ig-post-header">
                    <Link to={profileTo} className="ig-post-user">
                      {creator.profilePicture ? (
                        <img src={creator.profilePicture} alt="" className="ig-avatar" />
                      ) : (
                        <span className="ig-avatar ig-avatar--fallback">{initials(creator.fullName)}</span>
                      )}
                      <div className="ig-post-user-text">
                        <span className="ig-username">{creator.username ? `@${creator.username}` : creator.fullName || 'Creator'}</span>
                        <span className="ig-subline">{drop.category}</span>
                      </div>
                    </Link>
                    <div className="ig-post-header-right">
                      {free && <span className="ig-pill ig-pill--live">Free</span>}
                      {tab === 'for-you' && sales > 0 && <span className="ig-pill ig-pill--hot">{sales} sales</span>}
                      {drop.onSale ? <span className="ig-pill ig-pill--live">Live</span> : <span className="ig-pill">Ended</span>}
                    </div>
                  </header>

                  <div className="ig-post-media">
                    <FeedMediaCard
                      drop={drop}
                      free={free}
                      playFull={playFull}
                      onOpen={openDrop}
                    />
                  </div>

                  <div className="ig-post-actions">
                    <button type="button" className="ig-action-price" onClick={openDrop}>
                      {formatDropPrice(drop.price)}
                    </button>
                    <div className="ig-action-spacer" />
                    {sales > 0 && tab !== 'for-you' && (
                      <span className="ig-action-meta">{sales} sale{sales === 1 ? '' : 's'}</span>
                    )}
                    <button type="button" className="ig-action-cta" onClick={openDrop}>View</button>
                  </div>

                  <div className="ig-post-caption">
                    <Link to={href} className="ig-caption-title">{drop.title}</Link>
                    {drop.description && (
                      <p className="ig-caption-body">
                        {drop.description.length > 140
                          ? `${drop.description.slice(0, 140).trim()}…`
                          : drop.description}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div ref={sentinelRef} className="home-feed-sentinel" aria-hidden />
        {loading && !initialLoad && <div className="home-feed-loading-more">Loading more…</div>}
        {!hasMore && drops.length > 0 && visible.length > 0 && <div className="home-feed-end">You’re caught up</div>}
      </div>
    </div>
  );
};

export default HomeFeedPage;
