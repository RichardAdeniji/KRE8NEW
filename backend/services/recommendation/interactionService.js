/**
 * Validate and record feed interactions. Identity from auth only.
 */

const { EVENT_TYPES, WATCH } = require('./rankingConfig');
const { extractHashtagsFromDrop } = require('./hashtagUtils');

const ALLOWED = new Set(Object.values(EVENT_TYPES));

function parseMetadata(raw) {
  if (raw == null) return null;
  if (typeof raw === 'string') return raw.slice(0, 2000);
  try {
    return JSON.stringify(raw).slice(0, 2000);
  } catch {
    return null;
  }
}

async function resolveDropMeta(prisma, dropId) {
  const drop = await prisma.drop.findUnique({
    where: { id: dropId },
    select: { id: true, category: true, creatorId: true, status: true, title: true, description: true },
  });
  return drop;
}

function hashtagMeta(drop, metaObj) {
  const tags = extractHashtagsFromDrop(drop);
  if (tags.length) metaObj.hashtags = tags;
  return metaObj;
}

async function recordInteraction(prisma, {
  userId,
  dropId,
  eventType,
  idempotencyKey,
  watchSeconds,
  contentDurationSeconds,
  metadata,
}) {
  if (!userId) {
    return { success: false, status: 401, message: 'Authentication required' };
  }
  if (!dropId || !eventType) {
    return { success: false, status: 400, message: 'dropId and eventType required' };
  }
  if (!ALLOWED.has(eventType)) {
    return { success: false, status: 400, message: 'Unsupported eventType' };
  }

  const drop = await resolveDropMeta(prisma, dropId);
  if (!drop) {
    return { success: false, status: 404, message: 'Drop not found' };
  }

  let safeWatch = null;
  if (watchSeconds != null) {
    const w = Number(watchSeconds);
    const dur = contentDurationSeconds != null ? Number(contentDurationSeconds) : null;
    if (Number.isFinite(w) && w >= 0) {
      safeWatch = dur && Number.isFinite(dur) && dur > 0 ? Math.min(w, dur * 1.05) : Math.min(w, 3600);
    }
  }

  const metaObj = metadata && typeof metadata === 'object' ? { ...metadata } : {};
  if (safeWatch != null) metaObj.watchSeconds = safeWatch;
  if (contentDurationSeconds != null) metaObj.contentDurationSeconds = contentDurationSeconds;
  hashtagMeta(drop, metaObj);

  let finalType = eventType;
  if (
    (eventType === EVENT_TYPES.WATCH_PROGRESS || eventType === EVENT_TYPES.QUALIFIED_VIEW) &&
    safeWatch != null
  ) {
    const dur = Number(contentDurationSeconds);
    const meaningful =
      safeWatch >= WATCH.meaningfulMinSeconds ||
      (Number.isFinite(dur) && dur > 0 && safeWatch / dur >= WATCH.meaningfulFraction);
    if (eventType === EVENT_TYPES.WATCH_PROGRESS && meaningful) {
      finalType = EVENT_TYPES.QUALIFIED_VIEW;
    }
  }

  if (finalType === EVENT_TYPES.LIKE || finalType === EVENT_TYPES.UNLIKE) {
    return toggleLike(prisma, {
      userId,
      drop,
      unlike: finalType === EVENT_TYPES.UNLIKE,
      idempotencyKey,
    });
  }

  if (!prisma.dropInteraction) {
    return { success: false, status: 503, message: 'Interactions not available yet' };
  }

  if (idempotencyKey) {
    const existing = await prisma.dropInteraction.findFirst({
      where: { userId, idempotencyKey },
      select: { id: true },
    });
    if (existing) {
      return { success: true, duplicate: true, id: existing.id };
    }
  }

  const row = await prisma.dropInteraction.create({
    data: {
      userId,
      dropId: drop.id,
      creatorId: drop.creatorId,
      category: drop.category,
      eventType: finalType,
      idempotencyKey: idempotencyKey || null,
      metadata: parseMetadata(metaObj),
    },
  });

  await bumpEngagementAggregates(prisma, drop.id, finalType);

  try {
    await prisma.dropEvent.create({
      data: {
        dropId: drop.id,
        eventType: finalType,
        actorId: userId,
        metadata: parseMetadata({ source: 'interaction' }),
      },
    });
  } catch (_) {
    /* non-fatal */
  }

  return { success: true, id: row.id, eventType: finalType };
}

async function toggleLike(prisma, { userId, drop, unlike, idempotencyKey }) {
  if (!prisma.dropLike) {
    return { success: false, status: 503, message: 'Likes not available yet' };
  }

  const tagMeta = hashtagMeta(drop, {});

  if (unlike) {
    const deleted = await prisma.dropLike.deleteMany({
      where: { userId, dropId: drop.id },
    });
    if (deleted.count > 0) {
      await prisma.dropInteraction.create({
        data: {
          userId,
          dropId: drop.id,
          creatorId: drop.creatorId,
          category: drop.category,
          eventType: EVENT_TYPES.UNLIKE,
          idempotencyKey: idempotencyKey || null,
          metadata: parseMetadata(tagMeta),
        },
      }).catch(() => null);
      await bumpEngagementAggregates(prisma, drop.id, EVENT_TYPES.UNLIKE);
    }
    const count = await prisma.dropLike.count({ where: { dropId: drop.id } });
    return { success: true, liked: false, likeCount: count };
  }

  try {
    await prisma.dropLike.create({
      data: { userId, dropId: drop.id },
    });
  } catch (e) {
    if (e && (e.code === 'P2002' || String(e.message).includes('Unique'))) {
      const count = await prisma.dropLike.count({ where: { dropId: drop.id } });
      return { success: true, liked: true, likeCount: count, duplicate: true };
    }
    throw e;
  }

  await prisma.dropInteraction.create({
    data: {
      userId,
      dropId: drop.id,
      creatorId: drop.creatorId,
      category: drop.category,
      eventType: EVENT_TYPES.LIKE,
      idempotencyKey: idempotencyKey || null,
      metadata: parseMetadata(tagMeta),
    },
  }).catch(() => null);

  await bumpEngagementAggregates(prisma, drop.id, EVENT_TYPES.LIKE);

  const count = await prisma.dropLike.count({ where: { dropId: drop.id } });
  return { success: true, liked: true, likeCount: count };
}

async function bumpEngagementAggregates(prisma, dropId, eventType) {
  if (!prisma.dropEngagementStats) return;
  const fieldMap = {
    [EVENT_TYPES.LIKE]: { likes: 1 },
    [EVENT_TYPES.UNLIKE]: { likes: -1 },
    [EVENT_TYPES.SAVE]: { saves: 1 },
    [EVENT_TYPES.UNSAVE]: { saves: -1 },
    [EVENT_TYPES.SHARE]: { shares: 1 },
    [EVENT_TYPES.QUALIFIED_VIEW]: { qualifiedViews: 1 },
    [EVENT_TYPES.IMPRESSION]: { impressions: 1 },
    [EVENT_TYPES.PROFILE_VISIT]: { profileVisits: 1 },
    [EVENT_TYPES.HIRE_CLICK]: { hireClicks: 1 },
    [EVENT_TYPES.SKIP]: { skips: 1 },
    [EVENT_TYPES.VIDEO_COMPLETE]: { completions: 1 },
  };
  const delta = fieldMap[eventType];
  if (!delta) return;

  try {
    await prisma.dropEngagementStats.upsert({
      where: { dropId },
      create: {
        dropId,
        likes: Math.max(0, delta.likes || 0),
        saves: Math.max(0, delta.saves || 0),
        shares: Math.max(0, delta.shares || 0),
        qualifiedViews: Math.max(0, delta.qualifiedViews || 0),
        impressions: Math.max(0, delta.impressions || 0),
        profileVisits: Math.max(0, delta.profileVisits || 0),
        hireClicks: Math.max(0, delta.hireClicks || 0),
        skips: Math.max(0, delta.skips || 0),
        completions: Math.max(0, delta.completions || 0),
      },
      update: Object.fromEntries(
        Object.entries(delta).map(([k, v]) => [k, { increment: v }])
      ),
    });
  } catch (e) {
    console.warn('bumpEngagementAggregates', e.message);
  }
}

async function getLikeState(prisma, userId, dropIds) {
  if (!prisma.dropLike || !userId || !dropIds.length) {
    return { likedIds: new Set(), counts: {} };
  }
  const [likes, counts] = await Promise.all([
    prisma.dropLike.findMany({
      where: { userId, dropId: { in: dropIds } },
      select: { dropId: true },
    }),
    prisma.dropLike.groupBy({
      by: ['dropId'],
      where: { dropId: { in: dropIds } },
      _count: { _all: true },
    }),
  ]);
  const countMap = {};
  for (const row of counts) countMap[row.dropId] = row._count._all;
  return {
    likedIds: new Set(likes.map((l) => l.dropId)),
    counts: countMap,
  };
}

module.exports = {
  recordInteraction,
  toggleLike,
  getLikeState,
  EVENT_TYPES,
};
