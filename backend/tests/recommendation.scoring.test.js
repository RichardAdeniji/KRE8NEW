const {
  RANKING_WEIGHTS,
  assertWeightsSumToOne,
} = require('../services/recommendation/rankingConfig');
const {
  scoreInterest,
  scoreEngagement,
  scoreFreshness,
  scoreQuality,
  scoreAffinity,
  scoreHiringIntent,
  scoreDiscovery,
  finalScore,
  scoreCandidate,
} = require('../services/recommendation/scoringService');
const { applyDiversity } = require('../services/recommendation/diversityService');
const { buildInterestProfile } = require('../services/recommendation/interestService');
const { EVENT_TYPES } = require('../services/recommendation/rankingConfig');

describe('ranking config', () => {
  test('weights sum to 100%', () => {
    expect(assertWeightsSumToOne()).toBe(true);
    const sum = Object.values(RANKING_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 9);
  });
});

describe('factor scores', () => {
  test('interest prefers matching category', () => {
    const interests = { 'Video content': 0.9, Music: 0.2 };
    expect(scoreInterest(interests, 'Video content')).toBeGreaterThan(
      scoreInterest(interests, 'Music')
    );
    expect(scoreInterest({}, 'Video content')).toBe(50);
  });

  test('engagement is smoothed for low views', () => {
    const high = scoreEngagement({ likes: 50, qualifiedViews: 200, saves: 10, shares: 5, profileVisits: 8, hireClicks: 2 });
    const low = scoreEngagement({ likes: 1, qualifiedViews: 1, saves: 0, shares: 0, profileVisits: 0, hireClicks: 0 });
    expect(high).toBeGreaterThan(low);
    expect(low).toBeGreaterThan(0);
    expect(high).toBeLessThanOrEqual(100);
  });

  test('freshness decays with age', () => {
    const now = Date.now();
    const fresh = scoreFreshness(new Date(now).toISOString(), now);
    const old = scoreFreshness(new Date(now - 10 * 24 * 3600000).toISOString(), now);
    expect(fresh).toBeGreaterThan(old);
  });

  test('quality rewards complete drops', () => {
    const incomplete = scoreQuality({ title: 'x' });
    const complete = scoreQuality({
      title: 'Pro LUT Pack',
      description: 'Cinematic color grades for Nigerian light',
      category: 'Creative assets',
      coverImage: 'https://example.com/c.jpg',
      creatorId: 'u1',
      assets: [{ assetType: 'content' }],
      primaryContent: { id: 'a1' },
    });
    expect(complete).toBeGreaterThan(incomplete);
  });

  test('affinity neutral when missing', () => {
    expect(scoreAffinity(null)).toBe(50);
    expect(scoreAffinity(0.8)).toBe(80);
  });

  test('hiring intent does not equal confirmed hire', () => {
    const s = scoreHiringIntent({ 'Video content': 0.5 }, 'Video content', 0.1);
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThanOrEqual(100);
  });

  test('discovery boosts underexposed', () => {
    const newish = scoreDiscovery({ qualifiedViews: 2, creatorExposure: 1, isNewCreator: true });
    const popular = scoreDiscovery({ qualifiedViews: 500, creatorExposure: 40, isNewCreator: false });
    expect(newish).toBeGreaterThan(popular);
  });

  test('final score stays in 0–100', () => {
    const s = finalScore({ A: 100, B: 100, C: 100, D: 100, E: 100, F: 100, G: 100 });
    expect(s).toBeCloseTo(100, 5);
    const z = finalScore({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0 });
    expect(z).toBe(0);
  });
});

describe('likes in interest model', () => {
  test('like on video editing increases that category', () => {
    const profile = buildInterestProfile([
      {
        eventType: EVENT_TYPES.LIKE,
        category: 'Video content',
        creatorId: 'c1',
        createdAt: new Date().toISOString(),
      },
      {
        eventType: EVENT_TYPES.LIKE,
        category: 'Video content',
        creatorId: 'c2',
        createdAt: new Date().toISOString(),
      },
      {
        eventType: EVENT_TYPES.SKIP,
        category: 'Music',
        creatorId: 'c3',
        createdAt: new Date().toISOString(),
      },
    ]);
    expect(profile.interests['Video content']).toBeGreaterThan(
      profile.interests['Music'] || 0
    );
  });
});

describe('diversity', () => {
  test('limits consecutive same creator', () => {
    const ranked = [1, 1, 1, 2, 2, 3].map((c, i) => ({
      score: 100 - i,
      drop: { id: `d${i}`, creatorId: `c${c}` },
    }));
    const out = applyDiversity(ranked, { maxConsecutiveSameCreator: 2, maxSameCreatorInFirst10: 3 });
    let maxRun = 1;
    let run = 1;
    for (let i = 1; i < out.length; i++) {
      if (out[i].drop.creatorId === out[i - 1].drop.creatorId) run += 1;
      else run = 1;
      maxRun = Math.max(maxRun, run);
    }
    expect(maxRun).toBeLessThanOrEqual(2);
  });
});

describe('scoreCandidate', () => {
  test('missing stats do not crash', () => {
    const { score, factors } = scoreCandidate({
      drop: {
        id: '1',
        title: 'Test',
        description: 'A solid description here',
        category: 'Photos',
        creatorId: 'c1',
        publishAt: new Date().toISOString(),
        assets: [],
      },
      userInterests: {},
      userHiringByCategory: {},
      affinity: null,
      engagementStats: null,
      creatorMeta: null,
    });
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
    expect(factors.A).toBeDefined();
  });
});
