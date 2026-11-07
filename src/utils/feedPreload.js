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
  var ttl = entry.ttl || STREAM_TTL_MS;
  if (Date.now() - entry.at > ttl) {
    streamCache.delete(key);
    return null;
  }
  return entry.data;
}

export function setCachedStream(dropId, assetId, data) {
  if (!data || !data.url) return;
  var key = streamCacheKey(dropId, assetId);
  var ttl = STREAM_TTL_MS;
  var expiresIn = Number(data.expiresIn);
  if (expiresIn > 0) {
    ttl = Math.min(STREAM_TTL_MS, Math.max(15, expiresIn - 30) * 1000);
  }
  streamCache.set(key, { at: Date.now(), ttl: ttl, data: data });
  if (streamCache.size > MAX_STREAM_CACHE) {
    var oldest = streamCache.keys().next().value;
    streamCache.delete(oldest);
  }
}

export function clearStreamCache() {
  streamCache.clear();
}

/**
 * Warm browser connection to a stream URL without downloading the full file.
 * Uses preload=metadata only — full bodies stay for the active player.
 */
export function preloadVideo(url) {
  if (!url || typeof document === 'undefined') return;
  if (prefersReducedData()) return;

  try {
    var video = document.createElement('video');
    video.muted = true;
    video.preload = 'metadata';
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';
    video.src = url;

    var cleanup = function () {
      try {
        video.removeAttribute('src');
        video.load();
        if (video.parentNode) video.parentNode.removeChild(video);
      } catch (e) {
        /* ignore */
      }
    };

    video.addEventListener('loadedmetadata', function () {
      window.setTimeout(cleanup, 400);
    }, { once: true });

    video.addEventListener('error', cleanup, { once: true });
    document.body.appendChild(video);
  } catch (e) {
    /* ignore preload failures */
  }
}

/**
 * Prefetch a lightweight poster/image into the browser HTTP cache.
 */
export function preloadImage(url) {
  if (!url || typeof Image === 'undefined') return;
  if (prefersReducedData()) return;
  try {
    var img = new Image();
    img.decoding = 'async';
    img.src = url;
  } catch (e) {
    /* ignore */
  }
}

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
