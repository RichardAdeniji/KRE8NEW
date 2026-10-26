/**
 * Lightweight helpers for homepage feed preloading.
 * No extra deps — uses navigator.connection when available.
 */

const streamCache = new Map();
const STREAM_TTL_MS = 45 * 60 * 1000; // signed URLs ~1h; cache under that
const MAX_STREAM_CACHE = 24;

export function prefersReducedData() {
  try {
    if (typeof navigator !== 'undefined' && navigator.connection) {
      if (navigator.connection.saveData) return true;
      var t = navigator.connection.effectiveType;
      if (t === 'slow-2g' || t === '2g') return true;
    }
  } catch (e) {
    /* ignore */
  }
  return false;
}

/** 0 = constrained, 1 = default, 2 = roomy */
export function networkBudget() {
  if (prefersReducedData()) return 0;
  try {
    if (typeof navigator !== 'undefined' && navigator.connection) {
      var t = navigator.connection.effectiveType;
      if (t === '3g') return 1;
      if (t === '4g' || t === '5g') return 2;
    }
  } catch (e2) {
    /* ignore */
  }
  return 1;
}

export function mediaWindowSize() {
  var budget = networkBudget();
  if (budget === 0) return 1;
  if (budget === 2) return 2;
  return 1;
}

export function streamCacheKey(dropId, assetId) {
  return String(dropId) + ':' + String(assetId);
}

export function getCachedStream(dropId, assetId) {
  var key = streamCacheKey(dropId, assetId);
  var entry = streamCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > STREAM_TTL_MS) {
    streamCache.delete(key);
    return null;
  }
  return entry.data;
}

export function setCachedStream(dropId, assetId, data) {
  if (!data || !data.url) return;
  var key = streamCacheKey(dropId, assetId);
  streamCache.set(key, { at: Date.now(), data: data });
  if (streamCache.size > MAX_STREAM_CACHE) {
    var oldest = streamCache.keys().next().value;
    streamCache.delete(oldest);
  }
}

export function clearStreamCache() {
  streamCache.clear();
}

/**
 * Preload video element to populate browser cache
 * Uses browser's native caching; respects storage limits
 */
export function preloadVideo(url) {
  if (!url || typeof document === 'undefined') return;

  try {
    var video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.playsInline = true;
    video.style.position = 'absolute';
    video.style.visibility = 'hidden';
    video.style.width = '1px';
    video.style.height = '1px';
    video.src = url;

    // Remove after load to free memory
    video.addEventListener('canplay', function () {
      setTimeout(function () {
        if (video.parentNode) {
          video.parentNode.removeChild(video);
        }
        video.removeAttribute('src');
        video.load();
      }, 1000);
    }, { once: true });

    video.addEventListener('error', function () {
      if (video.parentNode) {
        video.parentNode.removeChild(video);
      }
    }, { once: true });

    document.body.appendChild(video);
  } catch (e) {
    /* ignore preload failures */
  }
}

/**
 * Check if URL is likely cached by browser
 * Heuristic based on recently visited URLs
 */
const recentlyVisited = new Set();
const VISIT_TTL_MS = 5 * 60 * 1000;

export function markUrlVisited(url) {
  if (!url) return;
  recentlyVisited.add(url);
  setTimeout(function () {
    recentlyVisited.delete(url);
  }, VISIT_TTL_MS);
}

export function isUrlLikelyCached(url) {
  return recentlyVisited.has(url);
}
