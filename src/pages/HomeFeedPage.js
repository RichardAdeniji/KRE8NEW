import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaHome, FaBook, FaCog } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import { fetchDrops } from '../utils/dropsApi';
import { filterByTab } from '../utils/feedClassify';
import StaffFeedView from '../components/drops/StaffFeedView';
import './drops/drops-shared.css';
import './HomeFeedPage.css';

const PAGE_SIZE = 24;
/** Prefetch next page when this many items remain in the loaded list */
const PREFETCH_REMAINING = 8;
/** Cap buffered pages to avoid unbounded memory growth */
const MAX_BUFFERED_ITEMS = 120;

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function prefersReducedData() {
  try {
    if (typeof navigator !== 'undefined' && navigator.connection) {
      if (navigator.connection.saveData) return true;
      const t = navigator.connection.effectiveType;
      if (t === 'slow-2g' || t === '2g') return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

function mergeUniqueById(prev, batch) {
  if (!batch?.length) return prev;
  const seen = new Set(prev.map((d) => String(d.id)));
  const next = [...prev];
  for (const item of batch) {
    const id = String(item.id);
    if (seen.has(id)) continue;
    seen.add(id);
    next.push(item);
  }
  if (next.length > MAX_BUFFERED_ITEMS) {
    return next.slice(next.length - MAX_BUFFERED_ITEMS);
  }
  return next;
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
  const requestedPagesRef = useRef(new Set());
  const hasMoreRef = useRef(true);
  const pageRef = useRef(1);

  const go = (path) => {
    setSettingsOpen(false);
    navigate(path);
  };

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  // Lock document scroll while the feed is mounted so only .tt-feed moves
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

  // Desktop / trackpad: one wheel gesture → one full post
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
    if (requestedPagesRef.current.has(pageNum) && append) return;

    loadingRef.current = true;
    requestedPagesRef.current.add(pageNum);
    setLoading(true);
    setError('');
    try {
      const data = await fetchDrops({ page: pageNum, limit: PAGE_SIZE });
      if (!data.success) {
        setError(data.message || 'Could not load feed');
        setHasMore(false);
        hasMoreRef.current = false;
        requestedPagesRef.current.delete(pageNum);
        return;
      }
      const batch = data.drops || [];
      setDrops((prev) => (append ? mergeUniqueById(prev, batch) : batch));

      const more =
        batch.length >= PAGE_SIZE &&
        (data.pagination?.totalPages
          ? pageNum < data.pagination.totalPages
          : data.totalPages
            ? pageNum < data.totalPages
            : batch.length === PAGE_SIZE);
      setHasMore(more);
      hasMoreRef.current = more;
      setPage(pageNum);
      pageRef.current = pageNum;
    } catch (e) {
      console.error(e);
      setError('Network error loading feed');
      setHasMore(false);
      hasMoreRef.current = false;
      requestedPagesRef.current.delete(pageNum);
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
    pageRef.current = 1;
    setHasMore(true);
    hasMoreRef.current = true;
    requestedPagesRef.current = new Set();
    loadPage(1, false);
  }, [authLoading, isAuthenticated, dropsUser, loadPage]);

  // After first page lands, prefetch page 2 in the background (skip on Save-Data / 2g)
  useEffect(() => {
    if (initialLoad || !dropsUser || !hasMore) return;
    if (prefersReducedData()) return;
    if (requestedPagesRef.current.has(2)) return;
    const t = window.setTimeout(() => {
      if (hasMoreRef.current && !loadingRef.current) {
        loadPage(2, true);
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [initialLoad, dropsUser, hasMore, loadPage]);

  // When remaining buffer is low, fetch next page early
  useEffect(() => {
    if (initialLoad || !dropsUser || !hasMore) return;
    if (drops.length < PREFETCH_REMAINING) return;
    const next = pageRef.current + 1;
    if (requestedPagesRef.current.has(next)) return;
    if (loadingRef.current) return;
    loadPage(next, true);
  }, [drops.length, initialLoad, dropsUser, hasMore, loadPage]);

  // Sentinel still covers deep scroll / tab switches
  useEffect(() => {
    if (!dropsUser || !hasMore || initialLoad) return;
    const el = sentinelRef.current;
    if (!el) return;

    const root = feedRef.current;
    const margin = prefersReducedData() ? '200px' : '800px';
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMoreRef.current && !loadingRef.current) {
          const next = pageRef.current + 1;
          if (!requestedPagesRef.current.has(next)) {
            loadPage(next, true);
          }
        }
      },
      { root: root || null, rootMargin: margin }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [dropsUser, hasMore, page, initialLoad, loadPage, drops.length]);

  const visible = useMemo(() => filterByTab(drops, tab), [drops, tab]);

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
        <div className="tt-shell">
          <div className="tt-coming-soon">
            <p className="tt-coming-soon-kicker">Coming soon</p>
            <h1 className="tt-coming-soon-title">Your feed is almost here</h1>
            <p className="tt-coming-soon-body">
              Drops is in a staff pilot. As a Creative you are set — the full feed opens on this same home
              next.
            </p>
            <div className="tt-coming-soon-actions">
              <button type="button" className="tt-btn tt-btn--primary" onClick={() => go('/profile')}>
                Open profile
              </button>
              <button type="button" className="tt-btn" onClick={() => go('/library')}>
                Library
              </button>
            </div>
          </div>

          <nav className="tt-bottom-nav" aria-label="Main">
            <button type="button" className="tt-nav-item tt-nav-item--active" aria-current="page">
              <FaHome className="tt-nav-icon" aria-hidden />
              <span className="tt-nav-label">Home</span>
            </button>
            <button type="button" className="tt-nav-item" onClick={() => go('/library')}>
              <FaBook className="tt-nav-icon" aria-hidden />
              <span className="tt-nav-label">Library</span>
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
                    ×
                  </button>
                </div>
                <button type="button" className="tt-settings-item" onClick={() => go('/profile')}>
                  Edit profile
                </button>
                <button type="button" className="tt-settings-item" onClick={() => go('/wallet')}>
                  Wallet
                </button>
                <button type="button" className="tt-settings-item" onClick={() => go('/privacy')}>
                  Help
                </button>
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
  }

  return (
    <div className="home-feed-page">
      <Helmet>
        <title>Home</title>
        <meta name="description" content="Your KRE8 feed — For you, Content, and Resources." />
      </Helmet>
      <StaffFeedView
        user={user}
        isAdmin={isAdmin}
        tab={tab}
        setTab={setTab}
        visible={visible}
        drops={drops}
        initialLoad={initialLoad}
        error={error}
        loading={loading}
        feedRef={feedRef}
        sentinelRef={sentinelRef}
        settingsOpen={settingsOpen}
        setSettingsOpen={setSettingsOpen}
        go={go}
        navigate={navigate}
        logout={logout}
      />
    </div>
  );
};

export default HomeFeedPage;
