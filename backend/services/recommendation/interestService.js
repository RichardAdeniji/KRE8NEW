/**
 * Build user category interests, hashtag interests, and creator affinity from interactions.
 */

const {
  INTEREST_SIGNAL_STRENGTH,
  INTEREST_HALF_LIFE_DAYS,
  ONBOARDING_INTEREST_HALF_LIFE_DAYS,
  EVENT_TYPES,
  decay,
} = require('./rankingConfig');
const { extractHashtags, extractHashtagsFromDrop } = require('./hashtagUtils');

function ageDays(iso, now = Date.now()) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, (now - t) / 86400000);
}

function signalForEvent(eventType) {
  switch (eventType) {
    case EVENT_TYPES.LIKE:
      return INTEREST_SIGNAL_STRENGTH.like;
    case EVENT_TYPES.SAVE:
      return INTEREST_SIGNAL_STRENGTH.save;
    case EVENT_TYPES.SHARE:
      return INTEREST_SIGNAL_STRENGTH.share;
    case EVENT_TYPES.WATCH_PROGRESS:
    case EVENT_TYPES.QUALIFIED_VIEW:
    case EVENT_TYPES.VIDEO_COMPLETE:
      return INTEREST_SIGNAL_STRENGTH.watch_meaningful;
    case EVENT_TYPES.PROFILE_VISIT:
      return INTEREST_SIGNAL_STRENGTH.profile_visit;
    case EVENT_TYPES.HIRE_CLICK:
      return INTEREST_SIGNAL_STRENGTH.hire_click;
    case EVENT_TYPES.SKIP:
      return INTEREST_SIGNAL_STRENGTH.skip;
    case EVENT_TYPES.UNLIKE:
    case EVENT_TYPES.UNSAVE:
      return 0;
    default:
      return 0;
  }
}

function parseMeta(row) {
  if (!row || row.metadata == null) return {};
  try {
    return typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata || {};
  } catch {
    return {};
  }
}

function tagsFromInteraction(row) {
  const m = parseMeta(row);
  if (Array.isArray(m.hashtags) && m.hashtags.length) {
    return m.hashtags.map((t) => String(t).toLowerCase().replace(/^#/, '')).filter(Boolean);
  }
  // Fallback: parse from stored description snapshot if present
  if (m.description) return extractHashtags(m.description);
  return [];
}

function normalizeMap(raw) {
  const keys = Object.keys(raw);
  if (!keys.length) return {};
  let max = 0;
  for (const k of keys) max = Math.max(max, Math.abs(raw[k]));
  if (max <= 0) return {};
  const out = {};
  for (const k of keys) {
    out[k] = Math.max(0, Math.min(1, raw[k] / max));
  }
  return out;
}

/**
 * @returns {{
 *   interests: Record<string, number>,
 *   hashtagInterests: Record<string, number>,
 *   hiringByCategory: Record<string, number>,
 *   affinityByCreator: Record<string, number>
 * }}
 */
function buildInterestProfile(interactions, { primarySkill, secondarySkill } = {}) {
  const now = Date.now();
  const catRaw = Object.create(null);
  const tagRaw = Object.create(null);
  const hireRaw = Object.create(null);
  const affRaw = Object.create(null);

  if (primarySkill) {
    const s = decay(
      INTEREST_SIGNAL_STRENGTH.explicit_interest,
      0,
      ONBOARDING_INTEREST_HALF_LIFE_DAYS
    );
    catRaw[primarySkill] = (catRaw[primarySkill] || 0) + s;
  }
  if (secondarySkill) {
    const s = decay(
      INTEREST_SIGNAL_STRENGTH.explicit_interest * 0.7,
      0,
      ONBOARDING_INTEREST_HALF_LIFE_DAYS
    );
    catRaw[secondarySkill] = (catRaw[secondarySkill] || 0) + s;
  }

  for (const row of interactions || []) {
    const base = signalForEvent(row.eventType);
    if (!base) continue;
    const m = parseMeta(row);
    if (m && m.failedLoad) continue;

    const age = ageDays(row.createdAt, now);
    const v = decay(base, age, INTEREST_HALF_LIFE_DAYS);
    const cat = row.category || '';
    if (cat) {
      catRaw[cat] = (catRaw[cat] || 0) + v;
      if (row.eventType === EVENT_TYPES.HIRE_CLICK) {
        hireRaw[cat] = (hireRaw[cat] || 0) + Math.abs(v);
      }
    }
    if (row.creatorId) {
      affRaw[row.creatorId] = (affRaw[row.creatorId] || 0) + Math.max(0, v);
    }

    // Hashtags from description (stored at interaction time)
    const tags = tagsFromInteraction(row);
    for (const tag of tags) {
      tagRaw[tag] = (tagRaw[tag] || 0) + v;
    }
  }

  return {
    interests: normalizeMap(catRaw),
    hashtagInterests: normalizeMap(tagRaw),
    hiringByCategory: normalizeMap(hireRaw),
    affinityByCreator: normalizeMap(affRaw),
  };
}

async function loadUserInteractions(prisma, userId, { limit = 500 } = {}) {
  if (!userId || !prisma.dropInteraction) return [];
  try {
    return await prisma.dropInteraction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        eventType: true,
        category: true,
        creatorId: true,
        dropId: true,
        createdAt: true,
        metadata: true,
      },
    });
  } catch (e) {
    console.warn('loadUserInteractions:', e.message);
    return [];
  }
}

async function getUserRecommendationContext(prisma, user) {
  if (!user || !user.id) {
    return {
      interests: {},
      hashtagInterests: {},
      hiringByCategory: {},
      affinityByCreator: {},
    };
  }
  const rows = await loadUserInteractions(prisma, user.id);
  return buildInterestProfile(rows, {
    primarySkill: user.primarySkill,
    secondarySkill: user.secondarySkill,
  });
}

module.exports = {
  signalForEvent,
  buildInterestProfile,
  loadUserInteractions,
  getUserRecommendationContext,
  extractHashtagsFromDrop,
};
