import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import DropMediaPreview from '../components/drops/DropMediaPreview';
import { useUser } from '../context/UserContext';
import { isStaff } from '../utils/staff';
import { fetchDrops } from '../utils/dropsApi';
import { formatNaira } from '../utils/money';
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

/**
 * Home — For you (ranked) · Content (video/audio) · Resources (packs, courses…)
 */
const HomeFeedPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const staff = isStaff(user);

  const [tab, setTab] = useState('for-you');
  const [drops, setDrops] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState('');
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);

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
  const activeMeta = FEED_TABS.find((t) => t.id === tab) || FEED_TABS[0];

  if (authLoading) {
    return (
      <div className="home-feed-page drops-page">
        <Navbar />
        <div className="ig-shell">
          <div className="drops-empty">Loading…</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="home-feed-page drops-page">
        <Navbar />
        <div className="ig-shell home-feed-gate">
          <h1 className="drops-headline">Sign in to open your feed</h1>
          <p className="drops-lead">Your home is where new Drops land.</p>
          <Link to="/auth?mode=login" className="drops-btn drops-btn-primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="home-feed-page drops-page">
        <Helmet>
          <title>Home</title>
        </Helmet>
        <Navbar />
        <div className="ig-shell home-feed-gate">
          <div className="drops-kicker">
            <div className="drops-kicker-rule" />
            <span className="drops-kicker-text">Home</span>
          </div>
          <h1 className="drops-headline">
            Feed is in
            <br />
            <span className="drops-headline-highlight">staff pilot</span>
          </h1>
          <p className="drops-lead">
            We’re testing a Drops-first home feed with the team. You’ll get the full scroll experience
            soon.
          </p>
          <Link to="/profile" className="drops-btn drops-btn-primary">
            Go to profile
          </Link>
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
      <Navbar />

      <div className="ig-shell">
        <nav className="ig-topbar ig-topbar--tabs" aria-label="Home sections">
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

        <p className="ig-tab-blurb">{activeMeta.blurb}</p>

        {initialLoad && <div className="drops-empty">Loading feed…</div>}

        {!initialLoad && error && drops.length === 0 && (
          <div className="drops-empty">
            <p style={{ color: '#b91c1c' }}>{error}</p>
          </div>
        )}

        {!initialLoad && !error && drops.length === 0 && (
          <div className="drops-empty">
            <p>No Drops yet.</p>
            <Link to="/drops/create" className="drops-btn drops-btn-primary" style={{ marginTop: 12 }}>
              Create the first one
            </Link>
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
            <button
              type="button"
              className="drops-btn drops-btn-secondary"
              style={{ marginTop: 12 }}
              onClick={() => setTab('for-you')}
            >
              Back to For you
            </button>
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

              return (
                <article key={drop.id} className="ig-post">
                  <header className="ig-post-header">
                    <Link to={profileTo} className="ig-post-user">
                      {creator.profilePicture ? (
                        <img src={creator.profilePicture} alt="" className="ig-avatar" />
                      ) : (
                        <span className="ig-avatar ig-avatar--fallback">
                          {initials(creator.fullName)}
                        </span>
                      )}
                      <div className="ig-post-user-text">
                        <span className="ig-username">
                          {creator.username
                            ? `@${creator.username}`
                            : creator.fullName || 'Creator'}
                        </span>
                        <span className="ig-subline">{drop.category}</span>
                      </div>
                    </Link>
                    <div className="ig-post-header-right">
                      {tab === 'for-you' && sales > 0 && (
                        <span className="ig-pill ig-pill--hot">{sales} sales</span>
                      )}
                      {drop.onSale ? (
                        <span className="ig-pill ig-pill--live">Live</span>
                      ) : (
                        <span className="ig-pill">Ended</span>
                      )}
                    </div>
                  </header>

                  <div className="ig-post-media">
                    <DropMediaPreview
                      src={drop.coverImage || drop.previewUrl}
                      alt={drop.title}
                      price={drop.price}
                      hasAccess={!!drop.hasAccess}
                      aspect="feed"
                      onUnlockClick={() => navigate(href)}
                    />
                  </div>

                  <div className="ig-post-actions">
                    <button
                      type="button"
                      className="ig-action-price"
                      onClick={() => navigate(href)}
                    >
                      {formatNaira(drop.price)}
                    </button>
                    <div className="ig-action-spacer" />
                    {sales > 0 && tab !== 'for-you' && (
                      <span className="ig-action-meta">
                        {sales} sale{sales === 1 ? '' : 's'}
                      </span>
                    )}
                    <button
                      type="button"
                      className="ig-action-cta"
                      onClick={() => navigate(href)}
                    >
                      View
                    </button>
                  </div>

                  <div className="ig-post-caption">
                    <Link to={href} className="ig-caption-title">
                      {drop.title}
                    </Link>
                    {drop.description && (
                      <p className="ig-caption-body">
                        <span className="ig-caption-name">
                          {creator.username || creator.fullName?.split(' ')[0] || 'Creator'}
                        </span>{' '}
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

        {loading && !initialLoad && (
          <div className="home-feed-loading-more">Loading more…</div>
        )}

        {!hasMore && drops.length > 0 && visible.length > 0 && (
          <div className="home-feed-end">You’re caught up</div>
        )}
      </div>
    </div>
  );
};

export default HomeFeedPage;
