/**
 * KRE8 Creative Highlights — ranking configuration (MVP).
 * Adjust weights and thresholds here; do not scatter magic numbers in scorers.
 */

const RANKING_WEIGHTS = Object.freeze({
  A_interest: 0.3,
  B_engagement: 0.2,
  C_affinity: 0.15,
  D_freshness: 0.1,
  E_quality: 0.1,
  F_hiring: 0.1,
  G_discovery: 0.05,
});

/** Relative signal strengths for user interest modelling (not percentages). */
const INTEREST_SIGNAL_STRENGTH = Object.freeze({
  like: 3,
  save: 4,
  share: 4,
  watch_meaningful: 2,
  profile_visit: 2,
  hire_click: 5,
  explicit_interest: 3,
  skip: -2,
});

const INTEREST_HALF_LIFE_DAYS = 30;
const ONBOARDING_INTEREST_HALF_LIFE_DAYS = 90;
const FRESHNESS_HALF_LIFE_HOURS = 72;

/** Engagement Bayesian prior (smoothing for low-exposure content). */
const ENGAGEMENT_PRIOR = Object.freeze({
  likes: 1,
  views: 20,
  saves: 0.5,
  shares: 0.3,
  profileVisits: 0.5,
  hireClicks: 0.2,
});

const DIVERSITY = Object.freeze({
  maxConsecutiveSameCreator: 2,
  maxSameCreatorInFirst10: 2,
  explorationShare: 0.15,
  recentExposureWindow: 50,
});

const CANDIDATE = Object.freeze({
  poolSize: 120,
  recentWindowHours: 168,
  minQualityScore: 25,
});

/** Watch: fraction of duration that counts as meaningful (or absolute seconds floor). */
const WATCH = Object.freeze({
  meaningfulFraction: 0.35,
  meaningfulMinSeconds: 8,
  qualifiedViewMinSeconds: 3,
});

const EVENT_TYPES = Object.freeze({
  IMPRESSION: 'impression',
  QUALIFIED_VIEW: 'qualified_view',
  WATCH_PROGRESS: 'watch_progress',
  VIDEO_COMPLETE: 'video_complete',
  LIKE: 'like',
  UNLIKE: 'unlike',
  SAVE: 'save',
  UNSAVE: 'unsave',
  SHARE: 'share',
  SKIP: 'skip',
  PROFILE_VISIT: 'profile_visit',
  HIRE_CLICK: 'hire_click',
});

function assertWeightsSumToOne(weights = RANKING_WEIGHTS) {
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1) > 1e-9) {
    throw new Error(`Ranking weights must sum to 1, got ${sum}`);
  }
  return true;
}

function clamp01to100(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

function decay(base, ageDays, halfLifeDays) {
  if (!Number.isFinite(base) || base === 0) return 0;
  if (!Number.isFinite(ageDays) || ageDays <= 0) return base;
  const hl = halfLifeDays > 0 ? halfLifeDays : INTEREST_HALF_LIFE_DAYS;
  return base * Math.pow(0.5, ageDays / hl);
}

module.exports = {
  RANKING_WEIGHTS,
  INTEREST_SIGNAL_STRENGTH,
  INTEREST_HALF_LIFE_DAYS,
  ONBOARDING_INTEREST_HALF_LIFE_DAYS,
  FRESHNESS_HALF_LIFE_HOURS,
  ENGAGEMENT_PRIOR,
  DIVERSITY,
  CANDIDATE,
  WATCH,
  EVENT_TYPES,
  assertWeightsSumToOne,
  clamp01to100,
  decay,
};
