/**
 * Cloudflare Stream integration for KRE8 Drops.
 *
 * When enabled (env configured):
 *  - After a video lands on R2 we ask Stream to pull a signed R2 URL and encode ABR/HLS.
 *  - Playback prefers a short-lived signed HLS manifest; R2 progressive remains the fallback.
 *
 * Env:
 *  CF_STREAM_API_TOKEN        – API token with Stream:Edit
 *  CF_STREAM_ACCOUNT_ID       – Cloudflare account id (defaults to R2_ACCOUNT_ID)
 *  CF_STREAM_CUSTOMER_CODE    – customer-<CODE> subdomain code from Stream dashboard
 *  CF_STREAM_WEBHOOK_SECRET   – optional webhook signature secret
 *  CF_STREAM_ENABLED          – set "false" to force-disable even if token present
 */

const { getSignedR2Url } = require('./storage');

function isStreamConfigured() {
  if (String(process.env.CF_STREAM_ENABLED || '').toLowerCase() === 'false') return false;
  const token = process.env.CF_STREAM_API_TOKEN;
  const accountId = process.env.CF_STREAM_ACCOUNT_ID || process.env.R2_ACCOUNT_ID;
  const customerCode = process.env.CF_STREAM_CUSTOMER_CODE;
  return !!(token && accountId && customerCode);
}

function accountId() {
  return process.env.CF_STREAM_ACCOUNT_ID || process.env.R2_ACCOUNT_ID;
}

function apiBase() {
  return `https://api.cloudflare.com/client/v4/accounts/${accountId()}`;
}

function authHeaders() {
  return {
    Authorization: `Bearer ${process.env.CF_STREAM_API_TOKEN}`,
    'Content-Type': 'application/json',
  };
}

function customerHost() {
  return `https://customer-${process.env.CF_STREAM_CUSTOMER_CODE}.cloudflarestream.com`;
}

async function copyFromSignedUrl(signedSourceUrl, meta = {}) {
  if (!isStreamConfigured()) return null;
  if (!signedSourceUrl) return null;

  const body = {
    url: signedSourceUrl,
    meta: {
      name: meta.name || meta.fileName || 'kre8-drop',
      dropId: meta.dropId || '',
      assetId: meta.assetId || '',
    },
    requireSignedURLs: true,
    allowedOrigins: ['kre8.ng', 'www.kre8.ng', 'localhost:1124', 'localhost:3000'],
  };

  const res = await fetch(`${apiBase()}/stream/copy`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success || !data.result) {
    console.error('Cloudflare Stream copy failed:', res.status, JSON.stringify(data).slice(0, 500));
    return null;
  }

  const result = data.result;
  return {
    uid: result.uid,
    status: result.readyToStream ? 'ready' : (result.status && result.status.state) || 'downloading',
    thumbnail: result.thumbnail || null,
  };
}

async function enqueueFromR2Key(storageKey, meta = {}) {
  if (!isStreamConfigured()) return null;
  try {
    const signed = await getSignedR2Url(storageKey, 6 * 60 * 60);
    return await copyFromSignedUrl(signed, meta);
  } catch (err) {
    console.error('enqueueFromR2Key failed:', err.message || err);
    return null;
  }
}

/**
 * Fetch live encoding status for one Stream video UID.
 * @returns {Promise<{ uid, ready, state, thumbnail, error? }|null>}
 */
async function fetchVideoDetails(videoUid) {
  if (!isStreamConfigured() || !videoUid) return null;

  const res = await fetch(`${apiBase()}/stream/${encodeURIComponent(videoUid)}`, {
    method: 'GET',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success || !data.result) {
    console.error('Stream video details failed:', videoUid, res.status, JSON.stringify(data).slice(0, 300));
    return {
      uid: videoUid,
      ready: false,
      state: 'error',
      thumbnail: null,
      error: (data.errors && data.errors[0] && data.errors[0].message) || `HTTP ${res.status}`,
    };
  }

  const result = data.result;
  const state = (result.status && result.status.state) || (result.readyToStream ? 'ready' : 'pending');
  const ready = result.readyToStream === true || state === 'ready';
  return {
    uid: result.uid || videoUid,
    ready,
    state: ready ? 'ready' : state,
    thumbnail: result.thumbnail || null,
    error: (result.status && result.status.errorReasonText) || null,
  };
}

async function createPlaybackToken(videoUid, expiresInSeconds = 3600) {
  if (!isStreamConfigured() || !videoUid) return null;

  const exp = Math.min(Math.max(60, expiresInSeconds), 24 * 60 * 60);
  const res = await fetch(`${apiBase()}/stream/${encodeURIComponent(videoUid)}/token`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + exp,
      downloadable: false,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success || !data.result || !data.result.token) {
    console.error('Stream token failed:', res.status, JSON.stringify(data).slice(0, 400));
    return null;
  }
  return data.result.token;
}

function playbackUrlsFromToken(token) {
  if (!token) return null;
  const host = customerHost();
  return {
    hls: `${host}/${token}/manifest/video.m3u8`,
    dash: `${host}/${token}/manifest/video.mpd`,
    iframe: `${host}/${token}/iframe`,
  };
}

async function getSignedPlayback(videoUid, expiresInSeconds = 3600) {
  const token = await createPlaybackToken(videoUid, expiresInSeconds);
  if (!token) return null;
  return {
    token,
    expiresIn: expiresInSeconds,
    ...playbackUrlsFromToken(token),
  };
}

function thumbnailUrl(videoUid) {
  if (!videoUid || !process.env.CF_STREAM_CUSTOMER_CODE) return null;
  return `${customerHost()}/${videoUid}/thumbnails/thumbnail.jpg`;
}

function parseWebhookPayload(body) {
  if (!body || typeof body !== 'object') return null;
  const uid =
    body.uid ||
    body.videoUID ||
    body.videoUid ||
    (body.data && (body.data.uid || body.data.videoUID)) ||
    null;
  const state =
    (body.status && body.status.state) ||
    body.state ||
    (body.data && body.data.status && body.data.status.state) ||
    body.readyToStream === true
      ? 'ready'
      : null;
  const ready =
    body.readyToStream === true ||
    state === 'ready' ||
    (body.status && body.status.state === 'ready');
  const thumbnail =
    body.thumbnail ||
    (body.data && body.data.thumbnail) ||
    (uid ? thumbnailUrl(uid) : null);
  if (!uid) return null;
  return { uid, state: ready ? 'ready' : state || 'processing', ready: !!ready, thumbnail };
}

function verifyWebhookSecret(req) {
  const secret = process.env.CF_STREAM_WEBHOOK_SECRET;
  if (!secret) return true;
  const header =
    req.headers['webhook-signature'] ||
    req.headers['cf-webhook-auth'] ||
    req.headers['authorization'] ||
    '';
  if (!header) return false;
  return String(header).includes(secret) || String(header) === secret;
}

module.exports = {
  isStreamConfigured,
  enqueueFromR2Key,
  copyFromSignedUrl,
  fetchVideoDetails,
  createPlaybackToken,
  getSignedPlayback,
  playbackUrlsFromToken,
  thumbnailUrl,
  parseWebhookPayload,
  verifyWebhookSecret,
};
