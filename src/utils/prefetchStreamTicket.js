/**
 * Prefetch stream tickets only (JSON) — never mounts a player.
 * Cuts the ~1–2s delay when scrolling to the next post.
 */
import { getAssetStreamUrl } from './dropsApi';
import { getCachedStream } from './feedPreload';

function primaryAssetId(drop) {
  if (!drop) return null;
  if (drop.primaryContent && drop.primaryContent.id) return drop.primaryContent.id;
  const assets = drop.assets || [];
  for (let i = 0; i < assets.length; i++) {
    const a = assets[i];
    const mime = String(a.contentType || '').toLowerCase();
    const kind = String(a.mediaKind || a.assetType || '').toLowerCase();
    if (mime.startsWith('video/') || mime.startsWith('audio/') || kind === 'video' || kind === 'audio') {
      return a.id;
    }
  }
  return assets[0] && assets[0].id ? assets[0].id : null;
}

export function prefetchStreamTicket(drop) {
  if (!drop || !drop.id) return;
  const assetId = primaryAssetId(drop);
  if (!assetId) return;
  if (getCachedStream(drop.id, assetId)) return;
  getAssetStreamUrl(drop.id, assetId).catch(function () {});
}

/** Prefetch active + next (+ optional prev) without mounting media. */
export function prefetchFeedWindow(drops, activeIndex) {
  if (!Array.isArray(drops) || !drops.length) return;
  const i = Math.max(0, activeIndex | 0);
  [i, i + 1, i + 2, i - 1].forEach(function (idx) {
    if (idx >= 0 && idx < drops.length) prefetchStreamTicket(drops[idx]);
  });
}
