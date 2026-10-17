import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import { useUser } from '../context/UserContext';
import { isStaff } from '../utils/staff';
import { fetchDrops } from '../utils/dropsApi';
import { formatNaira } from '../utils/money';
import './drops/drops-shared.css';
import './drops/DropsPage.css';
import './HomeFeedPage.css';

const PAGE_SIZE = 12;

const CATEGORY_COLORS = {
  'Graphic & Brand Design': '#EBE7E0',
  'Video & Motion': '#31C58C',
  'Social Media & Marketing': '#D3C8AE',
  Photography: '#9ADBB9',
  Writing: '#C7E9D5',
  'Fashion/Beauty': '#24844F',
  'Entertainment & Events': '#E2B34A',
  Other: '#EBE7E0',
};

/**
 * App home — doomscroll feed (Drops-first for staff pilot).
 * Logged-in non-staff get a simple placeholder until the feed opens wider.
 */
const HomeFeedPage = () => {
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const staff = isStaff(user);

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

      const totalPages =
        data.pagination?.totalPages ??
        data.totalPages ??
        (batch.length < PAGE_SIZE ? pageNum : pageNum + 1);
      const more =
        batch.length >= PAGE_SIZE &&
        (data.pagination?.totalPages
          ? pageNum < data.pagination.totalPages
          : data.totalPages
            ? pageNum < data.totalPages
            : batch.length === PAGE_SIZE);
      setHasMore(more);
      if (!more && totalPages) {
        /* keep hasMore false */
      }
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
      { rootMargin: '240px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [staff, hasMore, page, initialLoad, loadPage]);

  if (authLoading) {
    return (
      <div className="home-feed-page drops-page">
        <Navbar />
        <div className="drops-container">
          <div className="drops-empty">Loading…</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="home-feed-page drops-page">
        <Navbar />
        <div className="drops-container home-feed-gate">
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
        <div className="drops-container home-feed-gate">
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
        <meta name="description" content="Your KRE8 feed — new Drops as they go live." />
      </Helmet>
      <Navbar />

      <div className="drops-container home-feed-container">
        <div className="home-feed-header">
          <div className="drops-kicker">
            <div className="drops-kicker-rule" />
            <span className="drops-kicker-text">For you</span>
          </div>
          <h1 className="home-feed-title">Home</h1>
          <p className="home-feed-sub">New Drops as they land. Scroll for more.</p>
          <div className="home-feed-actions">
            <Link to="/drops/create" className="drops-btn drops-btn-primary drops-btn-sm">
              Create Drop
            </Link>
            <Link to="/drops" className="drops-btn drops-btn-secondary drops-btn-sm">
              Browse all
            </Link>
          </div>
        </div>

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

        {drops.length > 0 && (
          <div className="home-feed-list">
            {drops.map((drop) => (
              <Link
                key={drop.id}
                to={`/drops/${drop.slug || drop.id}`}
                className="home-feed-card"
              >
                <div
                  className="home-feed-cover"
                  style={{ '--c': CATEGORY_COLORS[drop.category] || '#EBE7E0' }}
                >
                  {drop.coverImage ? (
                    <img src={drop.coverImage} alt="" loading="lazy" />
                  ) : (
                    <span className="home-feed-cover-fallback">{drop.title}</span>
                  )}
                </div>
                <div className="home-feed-body">
                  <div className="home-feed-meta-row">
                    <span className="drops-blog-meta">{drop.category}</span>
                    {drop.onSale ? (
                      <span className="drops-blog-live">Live</span>
                    ) : (
                      <span className="drops-blog-ended">Ended</span>
                    )}
                  </div>
                  <h2 className="home-feed-card-title">{drop.title}</h2>
                  {drop.creator && (
                    <p className="drops-blog-exc">
                      by {drop.creator.fullName}
                      {drop.creator.username ? ` · @${drop.creator.username}` : ''}
                    </p>
                  )}
                  <div className="drops-blog-footer">
                    <span className="drops-gold">{formatNaira(drop.price)}</span>
                    {(drop._count?.purchases ?? 0) > 0 && (
                      <span className="drops-blog-meta">{drop._count.purchases} sales</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div ref={sentinelRef} className="home-feed-sentinel" aria-hidden />

        {loading && !initialLoad && (
          <div className="home-feed-loading-more">Loading more…</div>
        )}

        {!hasMore && drops.length > 0 && (
          <div className="home-feed-end">You’re caught up</div>
        )}
      </div>
    </div>
  );
};

export default HomeFeedPage;
