import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaHome, FaBars } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import { fetchDrops } from '../utils/dropsApi';
import { filterByTab } from '../utils/feedClassify';
import { prefersReducedData } from '../utils/feedPreload';
import StaffFeedView from '../components/drops/StaffFeedView';
import './drops/drops-shared.css';
import './HomeFeedPage.css';
import './feed-perf.css';

const PAGE_SIZE = 12;
/** Prefetch when this many items remain before the end of the buffer */
const PREFETCH_REMAINING = 5;
/** Hard cap so we never load the entire catalogue into memory */
const MAX_BUFFERED_ITEMS = 48;
const MAX_RETRIES = 2;
const RETRY_BASE_MS = 700;

function initials(name) {
  var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function mergeUniqueById(prev, batch) {
  if (!batch || !batch.length) return prev;
  var seen = new Set(
    prev.map(function (d) {
      return String(d.id);
    })
  );
  var next = prev.slice();
  for (var i = 0; i < batch.length; i++) {
    var item = batch[i];
    var id = String(item.id);
    if (seen.has(id)) continue;
    seen.add(id);
    next.push(item);
  }
  if (next.length > MAX_BUFFERED_ITEMS) {
    return next.slice(next.length - MAX_BUFFERED_ITEMS);
  }
  return next;
}

function isAbortError(err) {
  return (
    err &&
    (err.name === 'AbortError' ||
      err.code === 20 ||
      (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError'))
  );
}

const HomeFeedPage = function HomeFeedPage() {
  var navigate = useNavigate();
  var userCtx = useUser();
  var user = userCtx.user;
  var isAuthenticated = userCtx.isAuthenticated;
  var authLoading = userCtx.loading;
  var logout = userCtx.logout;
  var dropsUser = canAccessDrops(user);
  var isAdmin =
    user &&
    (['admin', 'super_admin'].indexOf(user.userType) !== -1 ||
      user.role === 'admin' ||
      user.role === 'super_admin');

  var tabState = useState('for-you');
  var tab = tabState[0];
  var setTab = tabState[1];
  var dropsState = useState([]);
  var drops = dropsState[0];
  var setDrops = dropsState[1];
  var pageState = useState(1);
  var page = pageState[0];
  var setPage = pageState[1];
  var hasMoreState = useState(true);
  var hasMore = hasMoreState[0];
  var setHasMore = hasMoreState[1];
  var loadingState = useState(false);
  var loading = loadingState[0];
  var setLoading = loadingState[1];
  var initialLoadState = useState(true);
  var initialLoad = initialLoadState[0];
  var setInitialLoad = initialLoadState[1];
  var errorState = useState('');
  var error = errorState[0];
  var setError = errorState[1];
  var settingsOpenState = useState(false);
  var settingsOpen = settingsOpenState[0];
  var setSettingsOpen = settingsOpenState[1];
  var sentinelRef = useRef(null);
  var feedRef = useRef(null);
  var loadingRef = useRef(false);
  var wheelLockRef = useRef(false);
  var requestedPagesRef = useRef(new Set());
  var hasMoreRef = useRef(true);
  var pageRef = useRef(1);
  var abortRef = useRef(null);
  var retryCountRef = useRef({});

  var go = useCallback(
    function (path) {
      setSettingsOpen(false);
      navigate(path);
    },
    [navigate]
  );

  useEffect(
    function () {
      hasMoreRef.current = hasMore;
    },
    [hasMore]
  );

  useEffect(
    function () {
      pageRef.current = page;
    },
    [page]
  );

  useEffect(
    function () {
      if (!dropsUser || !isAuthenticated) return undefined;
      var prevHtml = document.documentElement.style.overflow;
      var prevBody = document.body.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      return function () {
        document.documentElement.style.overflow = prevHtml;
        document.body.style.overflow = prevBody;
      };
    },
    [dropsUser, isAuthenticated]
  );

  useEffect(
    function () {
      var el = feedRef.current;
      if (!el || !dropsUser) return undefined;

      var onWheel = function (e) {
        if (e.target.closest && e.target.closest('[data-horizontal-scroll]')) return;

        if (wheelLockRef.current) {
          e.preventDefault();
          return;
        }

        if (Math.abs(e.deltaY) < 6) return;

        e.preventDefault();
        wheelLockRef.current = true;

        var h = el.clientHeight || window.innerHeight;
        var current = Math.round(el.scrollTop / h);
        var dir = e.deltaY > 0 ? 1 : -1;
        var nextIndex = Math.max(0, current + dir);
        el.scrollTo({ top: nextIndex * h, behavior: 'smooth' });

        window.setTimeout(function () {
          wheelLockRef.current = false;
        }, 420);
      };

      el.addEventListener('wheel', onWheel, { passive: false });
      return function () {
        el.removeEventListener('wheel', onWheel);
      };
    },
    [dropsUser, drops.length, tab]
  );

  var loadPage = useCallback(async function (pageNum, append) {
    if (loadingRef.current) return;
    if (requestedPagesRef.current.has(pageNum) && append) return;

    if (abortRef.current) {
      try {
        abortRef.current.abort();
      } catch (e) {
        /* ignore */
      }
    }
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    abortRef.current = controller;

    loadingRef.current = true;
    requestedPagesRef.current.add(pageNum);
    setLoading(true);
    setError('');

    var attempt = 0;
    var maxAttempts = MAX_RETRIES + 1;

    while (attempt < maxAttempts) {
      attempt += 1;
      try {
        var data = await fetchDrops({
          page: pageNum,
          limit: PAGE_SIZE,
          signal: controller ? controller.signal : undefined,
        });

        if (controller && controller.signal.aborted) return;

        if (!data.success) {
          setError(data.message || 'Could not load feed');
          setHasMore(false);
          hasMoreRef.current = false;
          requestedPagesRef.current.delete(pageNum);
          break;
        }

        var batch = data.drops || [];
        setDrops(function (prev) {
          return append ? mergeUniqueById(prev, batch) : batch;
        });

        var more =
          batch.length >= PAGE_SIZE &&
          (data.pagination && data.pagination.totalPages
            ? pageNum < data.pagination.totalPages
            : data.totalPages
              ? pageNum < data.totalPages
              : batch.length === PAGE_SIZE);
        setHasMore(more);
        hasMoreRef.current = more;
        setPage(pageNum);
        pageRef.current = pageNum;
        retryCountRef.current[pageNum] = 0;
        break;
      } catch (e) {
        if (isAbortError(e)) {
          requestedPagesRef.current.delete(pageNum);
          return;
        }
        console.error(e);
        if (attempt < maxAttempts) {
          var delay = RETRY_BASE_MS * attempt;
          await new Promise(function (r) {
            window.setTimeout(r, delay);
          });
          if (controller && controller.signal.aborted) {
            requestedPagesRef.current.delete(pageNum);
            return;
          }
          continue;
        }
        setError('Network error loading feed');
        setHasMore(false);
        hasMoreRef.current = false;
        requestedPagesRef.current.delete(pageNum);
      }
    }

    loadingRef.current = false;
    setLoading(false);
    setInitialLoad(false);
  }, []);

  useEffect(
    function () {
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
      retryCountRef.current = {};
      loadPage(1, false);

      return function () {
        if (abortRef.current) {
          try {
            abortRef.current.abort();
          } catch (e) {
            /* ignore */
          }
        }
      };
    },
    [authLoading, isAuthenticated, dropsUser, loadPage]
  );

  // Eager page-2 prefetch after first paint (skipped on constrained networks)
  useEffect(
    function () {
      if (initialLoad || !dropsUser || !hasMore) return;
      if (prefersReducedData()) return;
      if (requestedPagesRef.current.has(2)) return;
      var t = window.setTimeout(function () {
        if (hasMoreRef.current && !loadingRef.current) {
          loadPage(2, true);
        }
      }, 500);
      return function () {
        window.clearTimeout(t);
      };
    },
    [initialLoad, dropsUser, hasMore, loadPage]
  );

  // Prefetch next page when buffer is running low
  useEffect(
    function () {
      if (initialLoad || !dropsUser || !hasMore) return;
      if (drops.length < PREFETCH_REMAINING) return;
      var next = pageRef.current + 1;
      if (requestedPagesRef.current.has(next)) return;
      if (loadingRef.current) return;
      loadPage(next, true);
    },
    [drops.length, initialLoad, dropsUser, hasMore, loadPage]
  );

  // IntersectionObserver sentinel — load early enough that the next page is ready
  useEffect(
    function () {
      if (!dropsUser || !hasMore || initialLoad) return;
      var el = sentinelRef.current;
      if (!el) return;

      var root = feedRef.current;
      var margin = prefersReducedData() ? '160px' : '520px';
      var obs = new IntersectionObserver(
        function (entries) {
          if (entries[0] && entries[0].isIntersecting && hasMoreRef.current && !loadingRef.current) {
            var next = pageRef.current + 1;
            if (!requestedPagesRef.current.has(next)) {
              loadPage(next, true);
            }
          }
        },
        { root: root || null, rootMargin: margin }
      );
      obs.observe(el);
      return function () {
        obs.disconnect();
      };
    },
    [dropsUser, hasMore, page, initialLoad, loadPage, drops.length]
  );

  var visible = useMemo(
    function () {
      return filterByTab(drops, tab);
    },
    [drops, tab]
  );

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
              <button type="button" className="tt-btn tt-btn--primary" onClick={function () { go('/profile'); }}>
                Open profile
              </button>
            </div>
          </div>

          <nav className="tt-bottom-nav" aria-label="Main">
            <button type="button" className="tt-nav-item tt-nav-item--active" aria-current="page">
              <FaHome className="tt-nav-icon" aria-hidden />
              <span className="tt-nav-label">Home</span>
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
            <button
              type="button"
              className={'tt-nav-item' + (settingsOpen ? ' tt-nav-item--active' : '')}
              onClick={function () {
                setSettingsOpen(function (o) {
                  return !o;
                });
              }}
              aria-label="Menu"
              aria-expanded={settingsOpen}
            >
              <FaBars className="tt-nav-icon" aria-hidden />
              <span className="tt-nav-label">Menu</span>
            </button>
          </nav>

          {settingsOpen && (
            <>
              <button
                type="button"
                className="tt-settings-backdrop"
                aria-label="Close menu"
                onClick={function () {
                  setSettingsOpen(false);
                }}
              />
              <div className="tt-settings-sheet" role="dialog" aria-label="Menu">
                <div className="tt-settings-head">
                  <span>Menu</span>
                  <button
                    type="button"
                    className="tt-settings-close"
                    aria-label="Close"
                    onClick={function () {
                      setSettingsOpen(false);
                    }}
                  >
                    ×
                  </button>
                </div>
                <button type="button" className="tt-settings-item" onClick={function () { go('/profile'); }}>
                  Edit profile
                </button>
                <button type="button" className="tt-settings-item" onClick={function () { go('/wallet'); }}>
                  Wallet
                </button>
                <button type="button" className="tt-settings-item" onClick={function () { go('/privacy'); }}>
                  Help
                </button>
                <button
                  type="button"
                  className="tt-settings-item tt-settings-item--muted"
                  onClick={function () {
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
