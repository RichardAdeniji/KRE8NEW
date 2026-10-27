/**
 * Transparent multi-factor scoring for Creative Highlights.
 * All factors normalized 0–100 before weights.
 */

const {
  RANKING_WEIGHTS,
  FRESHNESS_HALF_LIFE_HOURS,
  ENGAGEMENT_PRIOR,
  clamp01to100,
  assertWeightsSumToOne,
} = require('./rankingConfig');
const { extractHashtagsFromDrop, hashtagOverlapScore } = require('./hashtagUtils');

assertWeightsSumToOne();

/**
 * A — Interest / category + hashtag relevance
 * @param {Record<string, number>} userInterests category -> strength 0..1
 * @param {string} category
 * @param {{ userHashtags?: Record<string, number>, dropHashtags?: string[] }} [opts]
 */
function scoreInterest(userInterests, category, opts = {}) {
  const userHashtags = opts.userHashtags || {};
  const dropHashtags = opts.dropHashtags || [];

  let catScore;
  if (!userInterests || !Object.keys(userInterests).length) {
    catScore = 50;
  } else {
    const key = String(category || '').trim();
    if (!key) catScore = 40;
    else if (userInterests[key] == null) catScore = 35;
    else catScore = clamp01to100(userInterests[key] * 100);
  }

  const tagOverlap = hashtagOverlapScore(userHashtags, dropHashtags);
  if (tagOverlap <= 0) return catScore;

  // Hashtag match can lift (or reinforce) category score without fully replacing it
  const tagScore = clamp01to100(tagOverlap * 100);
  return clamp01to100(catScore * 0.65 + tagScore * 0.35);
}

function scoreEngagement(stats = {}) {
  const views = Math.max(0, Number(stats.qualifiedViews) || 0);
  const likes = Math.max(0, Number(stats.likes) || 0);
  const saves = Math.max(0, Number(stats.saves) || 0);
  const shares = Math.max(0, Number(stats.shares) || 0);
  const profileVisits = Math.max(0, Number(stats.profileVisits) || 0);
  const hireClicks = Math.max(0, Number(stats.hireClicks) || 0);

  const p = ENGAGEMENT_PRIOR;
  const denom = views + p.views;
  const likeRate = (likes + p.likes) / denom;
  const saveRate = (saves + p.saves) / denom;
  const shareRate = (shares + p.shares) / denom;
  const profileRate = (profileVisits + p.profileVisits) / denom;
  const hireRate = (hireClicks + p.hireClicks) / denom;

  const raw =
    likeRate * 35 +
    saveRate * 25 +
    shareRate * 15 +
    profileRate * 15 +
    hireRate * 10;

  const volumeFactor = 1 + Math.log10(1 + views) / 10;
  return clamp01to100((raw * 100) / volumeFactor);
}

function scoreAffinity(affinity) {
  if (affinity == null || !Number.isFinite(affinity)) return 50;
  return clamp01to100(affinity * 100);
}

function scoreFreshness(publishedAt, now = Date.now()) {
  if (!publishedAt) return 20;
  const t = new Date(publishedAt).getTime();
  if (!Number.isFinite(t)) return 20;
  const ageHours = Math.max(0, (now - t) / 3600000);
  const score = 100 * Math.pow(0.5, ageHours / FRESHNESS_HALF_LIFE_HOURS);
  return clamp01to100(score);
}

function scoreQuality(drop) {
  if (!drop) return 0;
  let score = 40;
  if (drop.title && String(drop.title).trim().length >= 3) score += 12;
  if (drop.description && String(drop.description).trim().length >= 10) score += 12;
  if (drop.category && String(drop.category).trim()) score += 10;
  if (drop.coverImage) score += 10;
  if (drop.creatorId || (drop.creator && drop.creator.id)) score += 8;
  const assets = drop.assets || [];
  if (assets.length > 0) score += 8;
  if (drop.primaryContent || assets.some((a) => a.assetType === 'content')) score += 5;
  // Light boost when creators tag the work — helps discovery signals
  const tags = extractHashtagsFromDrop(drop);
  if (tags.length >= 1) score += 3;
  if (tags.length >= 3) score += 2;
  return clamp01to100(score);
}

function scoreHiringIntent(userHiringByCategory, category, contentHireRate) {
  const cat = String(category || '').trim();
  const userSignal =
    userHiringByCategory && cat && userHiringByCategory[cat] != null
      ? userHiringByCategory[cat]
      : 0;
  const contentSignal = Number.isFinite(contentHireRate) ? contentHireRate : 0;
  const combined = userSignal * 0.7 + Math.min(1, contentSignal) * 0.3;
  if (combined <= 0 && (!userHiringByCategory || !Object.keys(userHiringByCategory).length)) {
    return 40;
  }
  return clamp01to100(combined * 100);
}

function scoreDiscovery({ qualifiedViews = 0, creatorExposure = 0, isNewCreator = false }) {
  const viewBoost = Math.max(0, 1 - Math.min(1, qualifiedViews / 50));
  const creatorBoost = Math.max(0, 1 - Math.min(1, creatorExposure / 30));
  const newBoost = isNewCreator ? 0.25 : 0;
  return clamp01to100((viewBoost * 0.5 + creatorBoost * 0.35 + newBoost) * 100);
}

function finalScore(factors, weights = RANKING_WEIGHTS) {
  const A = clamp01to100(factors.A);
  const B = clamp01to100(factors.B);
  const C = clamp01to100(factors.C);
  const D = clamp01to100(factors.D);
  const E = clamp01to100(factors.E);
  const F = clamp01to100(factors.F);
  const G = clamp01to100(factors.G);
  const score =
    A * weights.A_interest +
    B * weights.B_engagement +
    C * weights.C_affinity +
    D * weights.D_freshness +
    E * weights.E_quality +
    F * weights.F_hiring +
    G * weights.G_discovery;
  return clamp01to100(score);
}

function scoreCandidate(ctx) {
  const {
    drop,
    userInterests,
    userHashtagInterests,
    userHiringByCategory,
    affinity,
    engagementStats,
    creatorMeta,
  } = ctx;

  const stats = engagementStats || {};
  const views = stats.qualifiedViews || 0;
  const hireClicks = stats.hireClicks || 0;
  const contentHireRate = views > 0 ? hireClicks / views : 0;
  const dropHashtags = extractHashtagsFromDrop(drop);

  const factors = {
    A: scoreInterest(userInterests, drop.category, {
      userHashtags: userHashtagInterests,
      dropHashtags,
    }),
    B: scoreEngagement(stats),
    C: scoreAffinity(affinity),
    D: scoreFreshness(drop.publishAt || drop.createdAt),
    E: scoreQuality(drop),
    F: scoreHiringIntent(userHiringByCategory, drop.category, contentHireRate),
    G: scoreDiscovery({
      qualifiedViews: views,
      creatorExposure: (creatorMeta && creatorMeta.exposureCount) || 0,
      isNewCreator: !!(creatorMeta && creatorMeta.isNew),
    }),
  };

  return {
    score: finalScore(factors),
    factors,
  };
}

module.exports = {
  scoreInterest,
  scoreEngagement,
  scoreAffinity,
  scoreFreshness,
  scoreQuality,
  scoreHiringIntent,
  scoreDiscovery,
  finalScore,
  scoreCandidate,
};
