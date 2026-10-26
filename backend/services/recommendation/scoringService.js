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

assertWeightsSumToOne();

/**
 * A — Interest / category relevance
 * @param {Record<string, number>} userInterests category -> strength 0..1
 * @param {string} category
 */
function scoreInterest(userInterests, category) {
  if (!userInterests || !Object.keys(userInterests).length) {
    return 50; // neutral cold-start
  }
  const key = String(category || '').trim();
  if (!key) return 40;
  const strength = userInterests[key];
  if (strength == null) {
    // adjacent / unknown category — slight exploration bias
    return 35;
  }
  return clamp01to100(strength * 100);
}

/**
 * B — Engagement quality with Bayesian smoothing
 * stats: { likes, qualifiedViews, saves, shares, profileVisits, hireClicks }
 */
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

  // Weighted blend of rates, scaled to 0–100
  const raw =
    likeRate * 35 +
    saveRate * 25 +
    shareRate * 15 +
    profileRate * 15 +
    hireRate * 10;

  // Cap runaway rates; log-dampen high volume slightly so mega posts don't dominate
  const volumeFactor = 1 + Math.log10(1 + views) / 10;
  return clamp01to100((raw * 100) / volumeFactor);
}

/**
 * C — Creator affinity 0–100 (neutral 50 when unknown)
 * @param {number|null|undefined} affinity 0..1 or null
 */
function scoreAffinity(affinity) {
  if (affinity == null || !Number.isFinite(affinity)) return 50;
  return clamp01to100(affinity * 100);
}

/**
 * D — Freshness from publish time
 */
function scoreFreshness(publishedAt, now = Date.now()) {
  if (!publishedAt) return 20;
  const t = new Date(publishedAt).getTime();
  if (!Number.isFinite(t)) return 20;
  const ageHours = Math.max(0, (now - t) / 3600000);
  const score = 100 * Math.pow(0.5, ageHours / FRESHNESS_HALF_LIFE_HOURS);
  return clamp01to100(score);
}

/**
 * E — Content quality / completeness (eligibility is separate)
 */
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
  return clamp01to100(score);
}

/**
 * F — Hiring / commercial intent match for this user×content
 * userHiringByCategory: category -> 0..1
 */
function scoreHiringIntent(userHiringByCategory, category, contentHireRate) {
  const cat = String(category || '').trim();
  const userSignal =
    userHiringByCategory && cat && userHiringByCategory[cat] != null
      ? userHiringByCategory[cat]
      : 0;
  const contentSignal = Number.isFinite(contentHireRate) ? contentHireRate : 0;
  // Blend user commercial interest in category with content's hire CTR proxy
  const combined = userSignal * 0.7 + Math.min(1, contentSignal) * 0.3;
  if (combined <= 0 && (!userHiringByCategory || !Object.keys(userHiringByCategory).length)) {
    return 40; // neutral when no hire history anywhere
  }
  return clamp01to100(combined * 100);
}

/**
 * G — Discovery / exploration boost for underexposed creators & content
 */
function scoreDiscovery({ qualifiedViews = 0, creatorExposure = 0, isNewCreator = false }) {
  const viewBoost = Math.max(0, 1 - Math.min(1, qualifiedViews / 50));
  const creatorBoost = Math.max(0, 1 - Math.min(1, creatorExposure / 30));
  const newBoost = isNewCreator ? 0.25 : 0;
  return clamp01to100((viewBoost * 0.5 + creatorBoost * 0.35 + newBoost) * 100);
}

/**
 * Final weighted score 0–100
 */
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
    userHiringByCategory,
    affinity,
    engagementStats,
    creatorMeta,
  } = ctx;

  const stats = engagementStats || {};
  const views = stats.qualifiedViews || 0;
  const hireClicks = stats.hireClicks || 0;
  const contentHireRate = views > 0 ? hireClicks / views : 0;

  const factors = {
    A: scoreInterest(userInterests, drop.category),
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
