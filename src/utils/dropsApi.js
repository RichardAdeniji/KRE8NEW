import { buildApiUrl } from './api';
import { getCachedStream, setCachedStream } from './feedPreload';

function authHeaders() {
  const token = localStorage.getItem('kre8_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function parseJson(res) {
  let data;
  try {
    data = await res.json();
  } catch {
    data = { success: false, message: 'Invalid response from server' };
  }
  if (res.status === 403 && data && data.code === 'ACCOUNT_INACTIVE') {
    try { localStorage.removeItem('kre8_token'); } catch (e) { /* ignore */ }
    window.dispatchEvent(new CustomEvent('kre8:account-inactive'));
  }
  return data;
}

/** Normalize stream ticket into a stable client shape. */
function normalizeStreamTicket(data) {
  if (!data || !data.success || !data.url) return data;
  var kind = data.protocol || data.kind || 'progressive';
  if (kind !== 'hls' && kind !== 'progressive') {
    kind = String(data.url).toLowerCase().indexOf('.m3u8') !== -1 ? 'hls' : 'progressive';
  }
  return {
    ...data,
    kind,
    protocol: kind,
    url: data.url,
    expiresIn: data.expiresIn,
    mediaKind: data.mediaKind,
    previewOnly: !!data.previewOnly,
    provider: data.provider || null,
  };
}

const inflightDrops = new Map();

const listCache = new Map();
const LIST_TTL_MS = 25 * 1000;
const LIST_STALE_MS = 90 * 1000;
const MAX_LIST_CACHE = 16;

function listCacheKey(paramsString) {
  const token = localStorage.getItem('kre8_token') || 'anon';
  const scope = token.slice(0, 16);
  return scope + '|' + paramsString;
}

function getListCache(key) {
  const entry = listCache.get(key);
  if (!entry) return null;
  const age = Date.now() - entry.at;
  if (age > LIST_STALE_MS) {
    listCache.delete(key);
    return null;
  }
  return { data: entry.data, fresh: age <= LIST_TTL_MS };
}

function setListCache(key, data) {
  if (!data || !data.success) return;
  listCache.set(key, { at: Date.now(), data });
  if (listCache.size > MAX_LIST_CACHE) {
    const oldest = listCache.keys().next().value;
    listCache.delete(oldest);
  }
}

export function invalidateDropsListCache() {
  listCache.clear();
}

export async function fetchDrop(idOrSlug) {
  const res = await fetch(buildApiUrl(`/drops/${encodeURIComponent(idOrSlug)}`), {
    headers: authHeaders(),
  });
  return parseJson(res);
}

export async function fetchDrops({
  page = 1,
  limit = 12,
  category,
  search,
  ranked = false,
  exclude,
  creatorId,
  signal,
  skipCache = false,
} = {}) {
  const params = new URLSearchParams({ page, limit });
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  if (creatorId) params.set('creatorId', creatorId);
  if (ranked && !creatorId) params.set('ranked', '1');
  if (exclude && exclude.length) params.set('exclude', exclude.slice(0, 50).join(','));
  const key = params.toString();
  const cacheKey = listCacheKey(key);

  if (!skipCache && !signal) {
    const hit = getListCache(cacheKey);
    if (hit && hit.fresh) return hit.data;
    if (hit && !hit.fresh) {
      if (!inflightDrops.has(key)) {
        const bg = (async () => {
          try {
            const res = await fetch(buildApiUrl(`/drops?${params}`), {
              headers: authHeaders(),
            });
            const data = await parseJson(res);
            setListCache(cacheKey, data);
            return data;
          } finally {
            inflightDrops.delete(key);
          }
        })();
        inflightDrops.set(key, bg);
      }
      return hit.data;
    }
  }

  if (inflightDrops.has(key) && !signal) {
    return inflightDrops.get(key);
  }

  const promise = (async () => {
    try {
      const res = await fetch(buildApiUrl(`/drops?${params}`), {
        headers: authHeaders(),
        signal,
      });
      const data = await parseJson(res);
      if (!signal) setListCache(cacheKey, data);
      return data;
    } finally {
      inflightDrops.delete(key);
    }
  })();

  if (!signal) {
    inflightDrops.set(key, promise);
  }
  return promise;
}

export async function trackDropInteraction({
  dropId,
  eventType,
  idempotencyKey,
  watchSeconds,
  contentDurationSeconds,
  metadata,
} = {}) {
  const res = await fetch(buildApiUrl('/drops/interactions'), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      dropId,
      eventType,
      idempotencyKey,
      watchSeconds,
      contentDurationSeconds,
      metadata,
    }),
  });
  return parseJson(res);
}

export async function likeDrop(dropId, idempotencyKey) {
  const res = await fetch(buildApiUrl(`/drops/${encodeURIComponent(dropId)}/like`), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ idempotencyKey }),
  });
  return parseJson(res);
}

export async function unlikeDrop(dropId, idempotencyKey) {
  const res = await fetch(buildApiUrl(`/drops/${encodeURIComponent(dropId)}/like`), {
    method: 'DELETE',
    headers: authHeaders(),
    body: JSON.stringify({ idempotencyKey }),
  });
  return parseJson(res);
}

export async function canPurchase(dropId) {
  const res = await fetch(buildApiUrl(`/drops/${dropId}/can-purchase`), {
    headers: authHeaders(),
  });
  return parseJson(res);
}

export async function startCheckout(dropId, callbackUrl) {
  // Framed print: never send buyers to digital Paystack with base price only.
  // Route them to KRE8 address checkout (print + delivery total).
  try {
    const dropRes = await fetch(buildApiUrl(`/drops/${dropId}`), {
      headers: authHeaders(),
    });
    const dropData = await parseJson(dropRes);
    if (dropData && dropData.success && dropData.drop && dropData.drop.physicalEnabled) {
      const path = '/checkout/physical/' + dropId;
      return {
        success: true,
        physicalCheckout: true,
        authorizationUrl: path,
      };
    }
  } catch (e) {
    // Fall through to digital checkout if drop lookup fails
  }

  const res = await fetch(buildApiUrl(`/drops/${dropId}/checkout`), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ callbackUrl }),
  });
  return parseJson(res);
}

export async function claimFreeDrop(dropId) {
  const res = await fetch(buildApiUrl(`/drops/${dropId}/claim`), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({}),
  });
  return parseJson(res);
}

export async function verifyPurchase(reference) {
  const res = await fetch(
    buildApiUrl(`/drops/purchases/verify/${encodeURIComponent(reference)}`),
    { headers: authHeaders() }
  );
  return parseJson(res);
}

export async function fetchLibrary({ page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({ page, limit });
  const res = await fetch(buildApiUrl(`/drops/library?${params}`), {
    headers: authHeaders(),
  });
  return parseJson(res);
}

export async function getAssetDownloadUrl(dropId, assetId) {
  const res = await fetch(
    buildApiUrl(`/drops/${dropId}/assets/${assetId}/download`),
    { headers: authHeaders() }
  );
  return parseJson(res);
}

export async function getAssetStreamUrl(dropId, assetId, { signal, skipCache } = {}) {
  if (!skipCache) {
    const cached = getCachedStream(dropId, assetId);
    if (cached) return { ...normalizeStreamTicket(cached), fromCache: true };
  }
  const res = await fetch(
    buildApiUrl(`/drops/${dropId}/assets/${assetId}/stream`),
    { headers: authHeaders(), signal }
  );
  const data = normalizeStreamTicket(await parseJson(res));
  if (data?.success && data.url) {
    setCachedStream(dropId, assetId, data);
  }
  return data;
}

export async function fetchMyDrops({ page = 1, limit = 20, status } = {}) {
  const params = new URLSearchParams({ page, limit });
  if (status) params.set('status', status);
  const res = await fetch(buildApiUrl(`/drops/mine?${params}`), {
    headers: authHeaders(),
  });
  return parseJson(res);
}

export async function fetchEarnings() {
  const res = await fetch(buildApiUrl('/drops/earnings'), { headers: authHeaders() });
  return parseJson(res);
}

export async function fetchSales({ page = 1, limit = 20, dropId } = {}) {
  const params = new URLSearchParams({ page, limit });
  if (dropId) params.set('dropId', dropId);
  const res = await fetch(buildApiUrl(`/drops/sales?${params}`), {
    headers: authHeaders(),
  });
  return parseJson(res);
}

export async function deleteDrop(dropId) {
  invalidateDropsListCache();
  const res = await fetch(buildApiUrl(`/drops/${dropId}`), {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return parseJson(res);
}
