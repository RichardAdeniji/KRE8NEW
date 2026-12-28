/**
 * Soft cache for the home feed so /home can paint cached drops
 * immediately while a fresh fetch runs in the background.
 * sessionStorage only — cleared when the tab closes.
 */

const KEY = 'kre8_home_feed_v2';
const MAX_ITEMS = 24;
const MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

/** Strip heavy fields we do not need to paint the first frame. */
function slimDrop(d) {
  if (!d || !d.id) return null;
  return {
    id: d.id,
    slug: d.slug,
    title: d.title,
    description: d.description,
    price: d.price,
    isFree: d.isFree,
    coverImage: d.coverImage,
    previewUrl: d.previewUrl,
    category: d.category,
    contentKind: d.contentKind,
    creatorId: d.creatorId,
    hasAccess: d.hasAccess,
    likedByMe: d.likedByMe,
    likeCount: d.likeCount,
    publishedAt: d.publishedAt,
    createdAt: d.createdAt,
    onSale: d.onSale,
    physicalEnabled: !!d.physicalEnabled,
    physicalPrice: d.physicalPrice != null ? d.physicalPrice : null,
    creator: d.creator
      ? {
          id: d.creator.id,
          username: d.creator.username,
          fullName: d.creator.fullName,
          profilePicture: d.creator.profilePicture,
        }
      : undefined,
    assets: Array.isArray(d.assets)
      ? d.assets.slice(0, 4).map(function (a) {
          return {
            id: a.id,
            contentType: a.contentType,
            mimeType: a.mimeType,
            fileName: a.fileName,
            url: a.url,
            assetType: a.assetType,
            accessLevel: a.accessLevel,
          };
        })
      : undefined,
    _count: d._count,
  };
}

export function readFeedCache() {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    var raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    var data = safeParse(raw);
    if (!data || !Array.isArray(data.drops) || !data.drops.length) return null;
    if (data.at && Date.now() - Number(data.at) > MAX_AGE_MS) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return {
      drops: data.drops,
      at: data.at || 0,
    };
  } catch (e) {
    return null;
  }
}

export function writeFeedCache(drops) {
  if (typeof sessionStorage === 'undefined') return;
  if (!Array.isArray(drops) || !drops.length) return;
  try {
    var slim = drops
      .slice(0, MAX_ITEMS)
      .map(slimDrop)
      .filter(Boolean);
    if (!slim.length) return;
    sessionStorage.setItem(
      KEY,
      JSON.stringify({
        at: Date.now(),
        drops: slim,
      })
    );
  } catch (e) {
    /* quota / private mode */
  }
}

export function clearFeedCache() {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(KEY);
  } catch (e) {
    /* ignore */
  }
}
