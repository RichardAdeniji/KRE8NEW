/**
 * Creative Highlights feed orchestration.
 */

const {
  isFreePrice,
  isDropOnSale,
  pickPrimaryContentAsset,
  pickPhotoAssets,
  resolveCoverImage,
  autoCloseExpiredDrops,
  autoPublishScheduledDrops,
} = require('../dropService');
const { CANDIDATE } = require('./rankingConfig');
const { scoreCandidate } = require('./scoringService');
const { applyDiversity, filterRecentExposures } = require('./diversityService');
const { getUserRecommendationContext } = require('./interestService');

/** Avoid running expiry/publish scans on every feed request. */
const LIFECYCLE_INTERVAL_MS = 60 * 1000;
let lastLifecycleAt = 0;
let lifecycleInFlight = null;

/** Shared candidate pool — public list is identical across users for ~20s. */
const CANDIDATE_CACHE_MS = 20 * 1000;
let candidateCache = { at: 0, rows: null };

async function maybeRunLifecycle(prisma) {
  const now = Date.now();
  if (now - lastLifecycleAt < LIFECYCLE_INTERVAL_MS) return;
  if (lifecycleInFlight) {
    try {
      await lifecycleInFlight;
    } catch (_) {
      /* ignore */
    }
    return;
  }
  lastLifecycleAt = now;
  lifecycleInFlight = Promise.all([
    autoCloseExpiredDrops(prisma).catch(() => null),
    autoPublishScheduledDrops(prisma).catch(() => null),
  ]).finally(() => {
    lifecycleInFlight = null;
  });
  await lifecycleInFlight;
}

function mapPublicDrop(d) {
  const free = isFreePrice(d.price);
  const primaryContent = pickPrimaryContentAsset(d.assets);
  const photos = pickPhotoAssets(d.assets);
  const coverImage = resolveCoverImage(d, d.assets || []) || d.coverImage;
  const { assets, ...rest } = d;
  // Drop heavy internal relations from feed payload
  delete rest._count;
  return {
    ...rest,
    coverImage,
    onSale: isDropOnSale(d),
    isFree: free,
    hasAccess: free,
    photos,
    assets: photos.length
      ? photos
      : (assets || []).map((a) => ({
          id: a.id,
          fileName: a.fileName,
          contentType: a.contentType,
          assetType: a.assetType,
          accessLevel: a.accessLevel,
          sortOrder: a.sortOrder,
          thumbnailUrl: a.thumbnailUrl || null,
        })),
    primaryContent:
      free ||
      primaryContent?.accessLevel === 'public' ||
      primaryContent?.accessLevel === 'preview'
        ? primaryContent
        : primaryContent
          ? {
              id: primaryContent.id,
              mediaKind: primaryContent.mediaKind,
              assetType: primaryContent.assetType,
              accessLevel: primaryContent.accessLevel,
              fileName: primaryContent.fileName,
              contentType: primaryContent.contentType,
              thumbnailUrl: primaryContent.thumbnailUrl || null,
            }
          : null,
  };
}

async function loadEngagementMap(prisma, dropIds) {
  const map = Object.create(null);
  if (!dropIds.length) return map;
  if (prisma.dropEngagementStats) {
    try {
      const rows = await prisma.dropEngagementStats.findMany({
        where: { dropId: { in: dropIds } },
      });
      for (const r of rows) {
        map[r.dropId] = {
          likes: r.likes,
          qualifiedViews: r.qualifiedViews,
          saves: r.saves,
          shares: r.shares,
          profileVisits: r.profileVisits,
          hireClicks: r.hireClicks,
        };
      }
    } catch (_) {
      /* missing table */
    }
  }
  return map;
}

async function loadCreatorMeta(prisma, creatorIds) {
  const meta = Object.create(null);
  if (!creatorIds.length) return meta;
  for (const id of creatorIds) {
    meta[id] = { exposureCount: 0, isNew: false };
  }
  try {
    const drops = await prisma.drop.groupBy({
      by: ['creatorId'],
      where: { creatorId: { in: creatorIds }, status: { in: ['live', 'closed'] } },
      _count: { _all: true },
      _min: { publishAt: true, createdAt: true },
    });
    const now = Date.now();
    for (const row of drops) {
      const first = row._min.publishAt || row._min.createdAt;
      const ageDays = first ? (now - new Date(first).getTime()) / 86400000 : 999;
      meta[row.creatorId] = {
        exposureCount: row._count._all,
        isNew: ageDays <= 21 && row._count._all <= 3,
      };
    }
  } catch (_) {
    /* ignore */
  }
  return meta;
}

async function fetchCandidateDrops(prisma, { limit = CANDIDATE.poolSize } = {}) {
  await maybeRunLifecycle(prisma);

  const now = Date.now();
  if (candidateCache.rows && now - candidateCache.at < CANDIDATE_CACHE_MS) {
    return candidateCache.rows;
  }

  const rows = await prisma.drop.findMany({
    where: { status: { in: ['live', 'closed'] } },
    include: {
      creator: {
        select: {
          id: true,
          fullName: true,
          username: true,
          profilePicture: true,
        },
      },
      assets: {
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          fileName: true,
          contentType: true,
          assetType: true,
          accessLevel: true,
          sortOrder: true,
          thumbnailUrl: true,
        },
      },
      _count: { select: { purchases: true } },
    },
    orderBy: [{ publishAt: 'desc' }, { createdAt: 'desc' }],
    take: Math.min(limit, 200),
  });

  candidateCache = { at: now, rows };
  return rows;
}

async function getRankedFeed(prisma, {
  user = null,
  page = 1,
  limit = 12,
  excludeIds = [],
} = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(Math.max(1, parseInt(limit, 10) || 12), 50);

  const candidates = await fetchCandidateDrops(prisma);
  const dropIds = candidates.map((d) => d.id);
  const creatorIds = [...new Set(candidates.map((d) => d.creatorId))];

  const [ctx, engagementMap, creatorMeta] = await Promise.all([
    user
      ? getUserRecommendationContext(prisma, user)
      : Promise.resolve({
          interests: {},
          hashtagInterests: {},
          hiringByCategory: {},
          affinityByCreator: {},
        }),
    loadEngagementMap(prisma, dropIds),
    loadCreatorMeta(prisma, creatorIds),
  ]);

  for (const d of candidates) {
    if (!engagementMap[d.id]) {
      engagementMap[d.id] = {
        likes: 0,
        qualifiedViews: 0,
        saves: 0,
        shares: 0,
        profileVisits: 0,
        hireClicks: 0,
      };
    }
    const purchases = (d._count && d._count.purchases) || 0;
    if (purchases > 0) {
      engagementMap[d.id].hireClicks = Math.max(engagementMap[d.id].hireClicks, purchases);
      engagementMap[d.id].qualifiedViews = Math.max(
        engagementMap[d.id].qualifiedViews,
        purchases * 3
      );
    }
  }

  let scored = candidates.map((drop) => {
    const { score, factors } = scoreCandidate({
      drop,
      userInterests: ctx.interests,
      userHashtagInterests: ctx.hashtagInterests,
      userHiringByCategory: ctx.hiringByCategory,
      affinity: ctx.affinityByCreator[drop.creatorId],
      engagementStats: engagementMap[drop.id],
      creatorMeta: creatorMeta[drop.creatorId],
    });
    return { drop, score, factors };
  });

  scored.sort((a, b) => b.score - a.score || String(b.drop.id).localeCompare(String(a.drop.id)));

  if (excludeIds && excludeIds.length) {
    scored = filterRecentExposures(scored, excludeIds);
  }

  scored = applyDiversity(scored);

  const total = scored.length;
  const start = (pageNum - 1) * pageSize;
  const pageItems = scored.slice(start, start + pageSize);

  return {
    success: true,
    drops: pageItems.map((item) => ({
      ...mapPublicDrop(item.drop),
    })),
    pagination: {
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    },
    ranking: 'personalized_v1_hashtags',
  };
}

module.exports = {
  getRankedFeed,
  fetchCandidateDrops,
  mapPublicDrop,
};
