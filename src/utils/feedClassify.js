/**
 * Home feed classification for Drops (pilot heuristics until contentType is on the API).
 *
 * - Content  → watchable media (video / audio-led)
 * - Resources → packs, LUTs, scripts, courses, design files, etc.
 * - For you  → ranked mix (popular + live), what we think is worth watching/buying
 */

const MEDIA_CATEGORIES = new Set([
  'Video & Motion',
  'Entertainment & Events',
  'Social Media & Marketing',
]);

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

export function isMediaContent(drop) {
  if (!drop) return false;
  const src = drop.coverImage || drop.previewUrl || '';
  if (isVideoUrl(src) || isAudioUrl(src)) return true;
  if (MEDIA_CATEGORIES.has(drop.category)) return true;
  if (drop.contentKind === 'video' || drop.contentKind === 'audio') return true;
  const assets = drop.assets || [];
  if (
    assets.some(
      (a) =>
        (a.mimeType && (a.mimeType.startsWith('video/') || a.mimeType.startsWith('audio/'))) ||
        isVideoUrl(a.fileName || a.url || '') ||
        isAudioUrl(a.fileName || a.url || '')
    )
  ) {
    return true;
  }
  return false;
}

export function isResourceContent(drop) {
  if (!drop) return false;
  if (isMediaContent(drop)) {
    // Still a resource if title/description screams pack/course (e.g. video course sold as files)
    const blob = `${drop.title || ''} ${drop.description || ''}`;
    if (RESOURCE_HINT.test(blob) && !isVideoUrl(drop.coverImage || '')) {
      return true;
    }
    return false;
  }
  return true;
}

export function popularityScore(drop) {
  const sales = drop._count?.purchases ?? drop.salesCount ?? 0;
  const liveBoost = drop.onSale ? 50 : 0;
  const recent =
    drop.publishedAt || drop.createdAt
      ? Math.min(30, Math.floor((Date.now() - new Date(drop.publishedAt || drop.createdAt).getTime()) / 86400000))
      : 30;
  const recencyBoost = Math.max(0, 30 - recent);
  return sales * 10 + liveBoost + recencyBoost;
}

export function rankForYou(drops) {
  return [...drops].sort((a, b) => popularityScore(b) - popularityScore(a));
}

export function filterByTab(drops, tab) {
  const list = drops || [];
  if (tab === 'content') return list.filter(isMediaContent);
  if (tab === 'resources') return list.filter(isResourceContent);
  // for-you: rank everything; prefer items with signal, but don't hide the rest
  return rankForYou(list);
}

export const FEED_TABS = [
  {
    id: 'for-you',
    label: 'For you',
    blurb: 'Popular and picks we think you’ll want to watch',
  },
  {
    id: 'content',
    label: 'Content',
    blurb: 'Video and audio on KRE8',
  },
  {
    id: 'resources',
    label: 'Resources',
    blurb: 'LUT packs, scripts, courses, templates, and more',
  },
];
