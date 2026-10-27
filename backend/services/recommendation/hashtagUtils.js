/**
 * Parse hashtags from free text (description / title).
 * Supports #lut #AbujaNight #video_edit
 */

const HASHTAG_RE = /#([a-zA-Z][\w]{1,48})/g;

function normalizeTag(tag) {
  return String(tag || '')
    .trim()
    .toLowerCase()
    .replace(/^#+/, '');
}

/**
 * @param {string} text
 * @returns {string[]} unique lowercase tags without #
 */
function extractHashtags(text) {
  const src = String(text || '');
  if (!src.includes('#')) return [];
  const seen = new Set();
  const out = [];
  let m;
  const re = new RegExp(HASHTAG_RE.source, 'g');
  while ((m = re.exec(src)) !== null) {
    const t = normalizeTag(m[1]);
    if (!t || t.length < 2) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= 24) break;
  }
  return out;
}

function extractHashtagsFromDrop(drop) {
  if (!drop) return [];
  const titleTags = extractHashtags(drop.title);
  const descTags = extractHashtags(drop.description);
  const seen = new Set(titleTags);
  const merged = titleTags.slice();
  for (const t of descTags) {
    if (seen.has(t)) continue;
    seen.add(t);
    merged.push(t);
    if (merged.length >= 24) break;
  }
  return merged;
}

/**
 * Overlap score 0..1 between user hashtag preference map and drop tags.
 * @param {Record<string, number>} userHashtags tag -> 0..1
 * @param {string[]} dropTags
 */
function hashtagOverlapScore(userHashtags, dropTags) {
  if (!userHashtags || !dropTags || !dropTags.length) return 0;
  const keys = Object.keys(userHashtags);
  if (!keys.length) return 0;
  let best = 0;
  let sum = 0;
  let hits = 0;
  for (const t of dropTags) {
    const s = userHashtags[t];
    if (s == null) continue;
    hits += 1;
    sum += s;
    if (s > best) best = s;
  }
  if (!hits) return 0;
  // Prefer strongest match, with a mild boost for multiple overlaps
  return Math.min(1, best * 0.75 + (sum / hits) * 0.25 + Math.min(0.15, hits * 0.05));
}

module.exports = {
  extractHashtags,
  extractHashtagsFromDrop,
  hashtagOverlapScore,
  normalizeTag,
};
