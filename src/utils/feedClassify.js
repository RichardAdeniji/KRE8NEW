/**
 * Home feed classification for Drops.
 * Content = watch/listen/photo media · Resources = packs, courses, assets, etc.
 * For you = server ranked order (do not re-sort client-side).
 */

const MEDIA_CATEGORIES = new Set(['Video content', 'Music', 'Tutorials', 'Photos']);

const RESOURCE_CATEGORIES = new Set(['Creative assets', 'Courses']);

const RESOURCE_HINT =
  /\b(lut|pack|preset|template|script|course|ebook|guide|brush|plugin|mockup|font|worksheet|notion|pdf)\b/i;

export function isVideoUrl(url = '') {
  if (!url) return false;
  const clean = String(url).split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg)$/i.test(clean) || clean.includes('/video');
}

export function isAudioUrl(url = '') {
  if (!url) return false;
  const clean = String(url).split('?')[0].toLowerCase();
  return /\.(mp3|wav|m4a|aac|flac|ogg)$/i.test(clean) || clean.includes('/audio');
}

export function isImageUrl(url = '') {
  if (!url) return false;
  const clean = String(url).split('?')[0].toLowerCase();
  return /\.(jpe?g|png|gif|webp|avif|heic|bmp)$/i.test(clean) || clean.includes('/image');
}

export function isPhotoDrop(drop) {
  if (!drop) return false;
  if (drop.category === 'Photos') return true;
  if (drop.contentKind === 'image' || drop.contentKind === 'photo') return true;
  const assets = drop.assets || [];
  const imageAssets = assets.filter(
    (a) =>
      (a.contentType && a.contentType.startsWith('image/')) ||
      isImageUrl(a.fileName || a.url || '')
  );
  if (imageAssets.length >= 2) return true;
  if (imageAssets.length === 1 && !isMediaContentExcludingPhotos(drop)) return true;
  return false;
}

function isMediaContentExcludingPhotos(drop) {
  if (!drop) return false;
  const src = drop.coverImage || drop.previewUrl || '';
  if (isVideoUrl(src) || isAudioUrl(src)) return true;
  if (['Video content', 'Music', 'Tutorials'].includes(drop.category)) return true;
  if (drop.contentKind === 'video' || drop.contentKind === 'audio') return true;
  const assets = drop.assets || [];
  return assets.some(
    (a) =>
      (a.mimeType && (a.mimeType.startsWith('video/') || a.mimeType.startsWith('audio/'))) ||
      (a.contentType && (a.contentType.startsWith('video/') || a.contentType.startsWith('audio/'))) ||
      isVideoUrl(a.fileName || a.url || '') ||
      isAudioUrl(a.fileName || a.url || '')
  );
}

export function isMediaContent(drop) {
  if (!drop) return false;
  if (isPhotoDrop(drop)) return true;
  const src = drop.coverImage || drop.previewUrl || '';
  if (isVideoUrl(src) || isAudioUrl(src)) return true;
  if (MEDIA_CATEGORIES.has(drop.category)) return true;
  if (drop.contentKind === 'video' || drop.contentKind === 'audio') return true;
  const assets = drop.assets || [];
  if (
    assets.some(
      (a) =>
        (a.mimeType && (a.mimeType.startsWith('video/') || a.mimeType.startsWith('audio/'))) ||
        (a.contentType &&
          (a.contentType.startsWith('video/') || a.contentType.startsWith('audio/'))) ||
        isVideoUrl(a.fileName || a.url || '') ||
        isAudioUrl(a.fileName || a.url || '')
    )
  ) {
    return true;
  }
  if (['Video & Motion', 'Entertainment & Events', 'Social Media & Marketing'].includes(drop.category)) {
    return true;
  }
  return false;
}

export function isResourceContent(drop) {
  if (!drop) return false;
  if (isPhotoDrop(drop)) return false;
  if (RESOURCE_CATEGORIES.has(drop.category)) return true;
  if (isMediaContent(drop)) {
    const blob = `${drop.title || ''} ${drop.description || ''}`;
    if (RESOURCE_HINT.test(blob) && !isVideoUrl(drop.coverImage || '')) return true;
    return false;
  }
  return true;
}

export function popularityScore(drop) {
  const sales = drop._count?.purchases ?? drop.salesCount ?? 0;
  const liveBoost = drop.onSale ? 50 : 0;
  const recent =
    drop.publishedAt || drop.createdAt
      ? Math.min(
          30,
          Math.floor(
            (Date.now() - new Date(drop.publishedAt || drop.createdAt).getTime()) / 86400000
          )
        )
      : 30;
  const recencyBoost = Math.max(0, 30 - recent);
  return sales * 10 + liveBoost + recencyBoost;
}

/** Legacy client ranking — prefer server ranked feed. */
export function rankForYou(drops) {
  return [...drops].sort((a, b) => popularityScore(b) - popularityScore(a));
}

export function filterByTab(drops, tab) {
  const list = drops || [];
  if (tab === 'content') return list.filter(isMediaContent);
  if (tab === 'resources') return list.filter(isResourceContent);
  // for-you: keep backend ranking order
  return list;
}

export const FEED_TABS = [
  { id: 'for-you', label: 'For you', blurb: '' },
  { id: 'content', label: 'Content', blurb: '' },
  { id: 'resources', label: 'Resources', blurb: '' },
];
