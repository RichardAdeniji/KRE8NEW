import { buildApiUrl } from './api';
import { getCachedStream, setCachedStream } from './feedPreload';

function authHeaders() {
  const token = localStorage.getItem('kre8_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function parseJson(res) {
  try {
    return await res.json();
  } catch {
    return { success: false, message: 'Invalid response from server' };
  }
}

/** In-flight dedupe for identical list requests */
const inflightDrops = new Map();

export async function fetchDrop(idOrSlug) {
  const res = await fetch(buildApiUrl(`/drops/${encodeURIComponent(idOrSlug)}`), {
    headers: authHeaders(),
  });
  return parseJson(res);
}

/**
 * List public drops. Supports AbortSignal and dedupes concurrent identical calls.
 * Pass ranked: true for Creative Highlights personalized ordering.
 * @param {{ page?: number, limit?: number, category?: string, search?: string, ranked?: boolean, exclude?: string[], signal?: AbortSignal }} opts
 */
export async function fetchDrops({
  page = 1,
  limit = 12,
  category,
  search,
  ranked = false,
  exclude,
  signal,
} = {}) {
  const params = new URLSearchParams({ page, limit });
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  if (ranked) params.set('ranked', '1');
  if (exclude && exclude.length) params.set('exclude', exclude.slice(0, 50).join(','));
  const key = params.toString();

  if (inflightDrops.has(key) && !signal) {
    return inflightDrops.get(key);
  }

  const promise = (async () => {
    try {
      const res = await fetch(buildApiUrl(`/drops?${params}`), {
        headers: authHeaders(),
        signal,
      });
      return parseJson(res);
    } finally {
      inflightDrops.delete(key);
    }
  })();

  if (!signal) {
    inflightDrops.set(key, promise);
  }
  return promise;
}

/** Record a feed interaction (impression, watch, skip, hire_click, …). */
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
  const res = await fetch(buildApiUrl(`/drops/${dropId}/checkout`), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ callbackUrl }),
  });
  return parseJson(res);
}

/** Claim a free Drop into Library (₦0 entitlement). */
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

/** Stream URL for video/audio (on-site only — no download). Uses short client cache. */
export async function getAssetStreamUrl(dropId, assetId, { signal, skipCache } = {}) {
  if (!skipCache) {
    const cached = getCachedStream(dropId, assetId);
    if (cached) return { ...cached, fromCache: true };
  }
  const res = await fetch(
    buildApiUrl(`/drops/${dropId}/assets/${assetId}/stream`),
    { headers: authHeaders(), signal }
  );
  const data = await parseJson(res);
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
  const res = await fetch(buildApiUrl(`/drops/${dropId}`), {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return parseJson(res);
}
