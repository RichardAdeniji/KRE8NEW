import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaHome, FaWallet } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import { fetchDrops, fetchDrop, fetchLibrary } from '../utils/dropsApi';
import { loginPath } from '../utils/authRedirect';
import { filterByTab } from '../utils/feedClassify';
import { prefersReducedData } from '../utils/feedPreload';
import { readFeedCache, writeFeedCache } from '../utils/feedCache';
import StaffFeedView from '../components/drops/StaffFeedView';
import './drops/drops-shared.css';
import './HomeFeedPage.css';
import './feed-perf.css';

const PAGE_SIZE = 12;
const MAX_BUFFERED_ITEMS = 48;
const MAX_RETRIES = 2;
const RETRY_BASE_MS = 700;

function initials(name) {
  var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function mergeUniqueById(prev, batch, activeIndex) {
  var base = prev || [];
  if (!batch || !batch.length) return { items: base, dropped: 0 };
  var seen = new Set(
    base.map(function (d) {
      return String(d.id);
    })
  );
  var next = base.slice();
  for (var i = 0; i < batch.length; i++) {
    var item = batch[i];
    var id = String(item.id);
    if (seen.has(id)) continue;
    seen.add(id);
    next.push(item);
  }
  var dropped = 0;
  if (next.length > MAX_BUFFERED_ITEMS) {
    var overflow = next.length - MAX_BUFFERED_ITEMS;
    var keepFrom = Math.min(overflow, Math.max(0, (activeIndex || 0) - 1));
    if (keepFrom > 0) {
      dropped = keepFrom;
      next = next.slice(keepFrom);
    }
  }
  return { items: next, dropped: dropped };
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
  var location = useLocation();
  var focus = new URLSearchParams(location.search).get('focus');
  var focusHandledRef = useRef('');
  var focusRequestedRef = useRef('');
  var userCtx = useUser();
  var user = userCtx.user;
  var isAuthenticated = userCtx.isAuthenticated;
  var authLoading = userCtx.loading;
  var dropsUser = canAccessDrops(user);
  var isAdmin =
    user &&
    (['admin', 'super_admin'].indexOf(user.userType) !== -1 ||
      user.role === 'admin' ||
      user.role === 'super_admin');

  var cachedBoot = useMemo(function () {
    return readFeedCache();
  }, []);

  var tabState = useState('for-you');
  var tab = tabState[0];
  var setTab = tabState[1];
  var dropsState = useState(function () {
    return (cachedBoot && cachedBoot.drops) || [];
  });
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
  var initialLoadState = useState(function () {
    return !(cachedBoot && cachedBoot.drops && cachedBoot.drops.length);
  });
  var initialLoad = initialLoadState[0];
  var setInitialLoad = initialLoadState[1];
  var errorState = useState('');
  var error = errorState[0];
  var setError = errorState[1];
  var sentinelRef = useRef(null);
  var feedRef = useRef(null);
  var loadingRef = useRef(false);
  var wheelLockRef = useRef(false);
  var requestedPagesRef = useRef(new Set());
  var hasMoreRef = useRef(true);
  var pageRef = useRef(1);
  var abortRef = useRef(null);
  var retryCountRef = useRef({});
  var loadGenRef = useRef(0);
  var trimRef = useRef(0);
  var activeIndexRef = useRef(0);
  var ownedState = useState(function () {
    return new Set();
  });
  var ownedIds = ownedState[0];
  var setOwnedIds = ownedState[1];

  var go = useCallback(
    function (path) {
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

  var onActiveIndex = useCallback(function (index) {
    activeIndexRef.current = index;
  }, []);

  var loadPage = useCallback(async function (pageNum, append) {
    if (loadingRef.current) return;
    if (requestedPagesRef.current.has(pageNum) && append) return;

    var gen = ++loadGenRef.current;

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

    try {
      var attempt = 0;
      var maxAttempts = MAX_RETRIES + 1;

      while (attempt < maxAttempts) {
        if (loadGenRef.current !== gen) return;
        attempt += 1;
        try {
          var data = await fetchDrops({
            page: pageNum,
            limit: PAGE_SIZE,
            ranked: true,
            signal: controller ? controller.signal : undefined,
          });

          if (loadGenRef.current !== gen || (controller && controller.signal.aborted)) return;

          if (!data.success) {
            setError(data.message || 'Could not load feed');
            setHasMore(false);
            hasMoreRef.current = false;
            requestedPagesRef.current.delete(pageNum);
            break;
          }

          var batch = data.drops || [];
          setDrops(function (prev) {
            if (!append) {
              trimRef.current = 0;
              writeFeedCache(batch);
              return batch;
            }
            var merged = mergeUniqueById(prev, batch, activeIndexRef.current);
            trimRef.current = merged.dropped || 0;
            writeFeedCache(merged.items);
            return merged.items;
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
          if (isAbortError(e) || loadGenRef.current !== gen) {
            if (loadGenRef.current === gen) requestedPagesRef.current.delete(pageNum);
            return;
          }
          console.error(e);
          if (attempt < maxAttempts) {
            var delay = RETRY_BASE_MS * attempt;
            await new Promise(function (r) {
              window.setTimeout(r, delay);
            });
            if (loadGenRef.current !== gen || (controller && controller.signal.aborted)) {
              if (loadGenRef.current === gen) requestedPagesRef.current.delete(pageNum);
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
    } finally {
      if (loadGenRef.current === gen) {
        loadingRef.current = false;
        setLoading(false);
        setInitialLoad(false);
      }
    }
  }, []);

  useEffect(
    function () {
      if (authLoading) return;
      if (!isAuthenticated || !dropsUser) {
        setInitialLoad(false);
        return;
      }
      // Soft refresh: keep cached drops on screen; do not wipe to empty.
      setPage(1);
      pageRef.current = 1;
      setHasMore(true);
      hasMoreRef.current = true;
      requestedPagesRef.current = new Set();
      retryCountRef.current = {};
      loadPage(1, false);

      return function () {
        loadGenRef.current += 1;
        loadingRef.current = false;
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

  useEffect(
    function () {
      if (!isAuthenticated || !dropsUser) return undefined;
      var cancelled = false;
      fetchLibrary({ page: 1, limit: 50 })
        .then(function (data) {
          if (cancelled || !data || !data.success) return;
          var ids = new Set();
          (data.items || []).forEach(function (item) {
            var id = item.dropId || (item.drop && item.drop.id);
            if (id) ids.add(String(id));
          });
          setOwnedIds(ids);
        })
        .catch(function () {});
      return function () {
        cancelled = true;
      };
    },
    [isAuthenticated, dropsUser]
  );

  useLayoutEffect(
    function () {
      var dropped = trimRef.current;
      if (!dropped) return;
      trimRef.current = 0;
      var el = feedRef.current;
      if (!el) return;
      var h = el.clientHeight || 0;
      if (!h) return;
      el.scrollTop = Math.max(0, el.scrollTop - dropped * h);
      activeIndexRef.current = Math.max(0, activeIndexRef.current - dropped);
    },
    [drops]
  );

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

  useEffect(
    function () {
      if (!focus || !dropsUser || initialLoad) return;
      if (focusHandledRef.current === focus) return;
      var match = drops.find(function (d) {
        return String(d.id) === focus || String(d.slug || '') === focus;
      });
      if (match) {
        focusHandledRef.current = focus;
        window.requestAnimationFrame(function () {
          var el = document.querySelector('[data-drop-id="' + match.id + '"]');
          if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
        });
        return;
      }
      if (focusRequestedRef.current === focus) return;
      focusRequestedRef.current = focus;
      var cancelled = false;
      fetchDrop(focus).then(function (res) {
        if (cancelled || !res || !res.success || !res.drop) return;
        focusHandledRef.current = focus;
        setDrops(function (prev) {
          if (prev.some(function (d) { return d.id === res.drop.id; })) return prev;
          return [res.drop].concat(prev);
        });
        window.setTimeout(function () {
          var el = document.querySelector('[data-drop-id="' + res.drop.id + '"]');
          if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
        }, 50);
      });
      return function () {
        cancelled = true;
      };
    },
    [focus, drops, dropsUser, initialLoad]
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
        <div className="tt-shell" aria-busy="true" aria-label="Loading feed">
          <div className="tt-feed-skeleton">
            <div className="tt-skel-card" />
            <div className="tt-skel-card" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    var next = location.pathname + (location.search || '');
    return <Navigate to={loginPath(next)} replace />;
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
              Your account type does not include Drops yet. Creatives and freelancers get the full feed on
              this home.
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
          </nav>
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
        go={go}
        navigate={navigate}
        ownedIds={ownedIds}
        onActiveIndex={onActiveIndex}
      />
    </div>
  );
};

export default HomeFeedPage;
