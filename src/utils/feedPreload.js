/**
 * Ticket cache only. Neighbor video/image preloading removed — Stream serves on demand.
 */

const streamCache = new Map();
const STREAM_TTL_MS = 45 * 60 * 1000;
const MAX_STREAM_CACHE = 16;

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

/** @deprecated no-op — preloading removed */
export function prefersReducedData() {
  return false;
}

/** @deprecated no-op */
export function networkBudget() {
  return 1;
}

/** @deprecated no-op */
export function mediaWindowSize() {
  return 1;
}

/** @deprecated no-op */
export function preloadVideo() {}

/** @deprecated no-op */
export function preloadImage() {}

/** @deprecated no-op */
export function markUrlVisited() {}

/** @deprecated */
export function isUrlLikelyCached() {
  return false;
}
