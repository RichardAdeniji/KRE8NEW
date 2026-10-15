/**
 * KRE8 Drops — Drop lifecycle & CRUD helpers
 */

const { randomUUID } = require('crypto');

/**
 * Generate a URL-safe slug from title + short id suffix.
 */
function makeSlug(title) {
  const base = (title || 'drop')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
  const suffix = randomUUID().slice(0, 6);
  return `${base}-${suffix}`;
}

/**
 * Convert naira amount to kobo (integer).
 * Accepts either naira (float/number) or already-kobo if isKobo=true.
 */
function toKobo(amount, isKobo = false) {
  if (isKobo) return Math.round(Number(amount));
  return Math.round(Number(amount) * 100);
}

/**
 * Server-side sale window check.
 */
function isDropOnSale(drop) {
  if (!drop) return false;
  if (drop.status !== 'live') return false;
  const now = new Date();
  if (drop.publishAt && new Date(drop.publishAt) > now) return false;
  if (drop.saleEndsAt && new Date(drop.saleEndsAt) <= now) return false;
  return true;
}

/**
 * Create a Drop (starts in draft).
 */
async function createDrop(prisma, creatorId, data) {
  const {
    title,
    description,
    category,
    coverImage,
    price, // expected in naira from client; convert to kobo
    currency = 'NGN',
    publishAt,
    saleEndsAt,
    previewText,
    rightsConfirmed = false,
    priceIsKobo = false,
  } = data;

  if (!title || !description || !category) {
    return { success: false, error: 'title, description and category are required' };
  }
  if (price === undefined || price === null || Number(price) < 0) {
    return { success: false, error: 'A valid price is required' };
  }
  if (!rightsConfirmed) {
    return { success: false, error: 'You must confirm content rights before creating a Drop' };
  }

  const priceKobo = toKobo(price, priceIsKobo);
  const slug = makeSlug(title);

  const drop = await prisma.drop.create({
    data: {
      creatorId,
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      coverImage: coverImage || null,
      price: priceKobo,
      currency,
      status: 'draft',
      publishAt: publishAt ? new Date(publishAt) : null,
      saleEndsAt: saleEndsAt ? new Date(saleEndsAt) : null,
      slug,
      previewText: previewText || null,
      rightsConfirmed: true,
    },
    include: {
      assets: true,
      creator: {
        select: {
          id: true,
          fullName: true,
          username: true,
          profilePicture: true,
        },
      },
    },
  });

  await prisma.dropEvent.create({
    data: {
      dropId: drop.id,
      eventType: 'created',
      actorId: creatorId,
      metadata: JSON.stringify({ title: drop.title, priceKobo }),
    },
  });

  return { success: true, drop };
}

/**
 * Update a Drop (only owner, and only while draft/scheduled).
 * Price/description changes never affect past purchases.
 */
async function updateDrop(prisma, dropId, creatorId, data) {
  const existing = await prisma.drop.findUnique({ where: { id: dropId } });
  if (!existing) return { success: false, error: 'Drop not found', status: 404 };
  if (existing.creatorId !== creatorId) {
    return { success: false, error: 'Not authorized', status: 403 };
  }
  if (!['draft', 'scheduled'].includes(existing.status)) {
    return {
      success: false,
      error: 'Only draft or scheduled Drops can be fully edited. Live Drops have limited edits.',
      status: 400,
    };
  }

  const updateData = {};
  if (data.title !== undefined) updateData.title = String(data.title).trim();
  if (data.description !== undefined) updateData.description = String(data.description).trim();
  if (data.category !== undefined) updateData.category = String(data.category).trim();
  if (data.coverImage !== undefined) updateData.coverImage = data.coverImage || null;
  if (data.previewText !== undefined) updateData.previewText = data.previewText || null;
  if (data.publishAt !== undefined) {
    updateData.publishAt = data.publishAt ? new Date(data.publishAt) : null;
  }
  if (data.saleEndsAt !== undefined) {
    updateData.saleEndsAt = data.saleEndsAt ? new Date(data.saleEndsAt) : null;
  }
  if (data.price !== undefined) {
    updateData.price = toKobo(data.price, data.priceIsKobo);
  }

  const drop = await prisma.drop.update({
    where: { id: dropId },
    data: updateData,
    include: {
      assets: true,
      creator: {
        select: {
          id: true,
          fullName: true,
          username: true,
          profilePicture: true,
        },
      },
    },
  });

  await prisma.dropEvent.create({
    data: {
      dropId,
      eventType: 'updated',
      actorId: creatorId,
      metadata: JSON.stringify({ fields: Object.keys(updateData) }),
    },
  });

  return { success: true, drop };
}

/**
 * Publish a Drop (immediate or scheduled).
 */
async function publishDrop(prisma, dropId, creatorId) {
  const existing = await prisma.drop.findUnique({
    where: { id: dropId },
    include: { assets: true },
  });
  if (!existing) return { success: false, error: 'Drop not found', status: 404 };
  if (existing.creatorId !== creatorId) {
    return { success: false, error: 'Not authorized', status: 403 };
  }
  if (!['draft', 'scheduled'].includes(existing.status)) {
    return { success: false, error: 'Drop is already published or closed', status: 400 };
  }

  // Require at least one content asset
  const hasContent = (existing.assets || []).some(
    (a) => a.assetType === 'content' || a.accessLevel === 'private'
  );
  if (!hasContent) {
    return {
      success: false,
      error: 'Add at least one content file before publishing',
      status: 400,
    };
  }

  const now = new Date();
  let newStatus = 'live';
  let publishAt = existing.publishAt;

  if (publishAt && new Date(publishAt) > now) {
    newStatus = 'scheduled';
  } else {
    publishAt = publishAt || now;
    newStatus = 'live';
  }

  const drop = await prisma.drop.update({
    where: { id: dropId },
    data: {
      status: newStatus,
      publishAt,
    },
    include: {
      assets: true,
      creator: {
        select: {
          id: true,
          fullName: true,
          username: true,
          profilePicture: true,
        },
      },
    },
  });

  await prisma.dropEvent.create({
    data: {
      dropId,
      eventType: newStatus === 'live' ? 'published' : 'scheduled',
      actorId: creatorId,
      metadata: JSON.stringify({ status: newStatus, publishAt }),
    },
  });

  return { success: true, drop };
}

/**
 * Close a Drop for new sales. Existing buyers keep access.
 */
async function closeDrop(prisma, dropId, actorId, reason = 'closed_by_creator') {
  const existing = await prisma.drop.findUnique({ where: { id: dropId } });
  if (!existing) return { success: false, error: 'Drop not found', status: 404 };

  // Creator or admin
  // (admin check done at route layer if needed)
  if (existing.creatorId !== actorId) {
    return { success: false, error: 'Not authorized', status: 403 };
  }

  if (existing.status === 'closed') {
    return { success: true, drop: existing, alreadyClosed: true };
  }

  const drop = await prisma.drop.update({
    where: { id: dropId },
    data: { status: 'closed' },
  });

  await prisma.dropEvent.create({
    data: {
      dropId,
      eventType: 'closed',
      actorId,
      metadata: JSON.stringify({ reason }),
    },
  });

  return { success: true, drop };
}

/**
 * Auto-close Drops whose saleEndsAt has passed (call from cron or on read).
 */
async function autoCloseExpiredDrops(prisma) {
  const now = new Date();
  const expired = await prisma.drop.findMany({
    where: {
      status: 'live',
      saleEndsAt: { lte: now },
    },
    select: { id: true },
  });

  if (expired.length === 0) return { closed: 0 };

  await prisma.drop.updateMany({
    where: {
      id: { in: expired.map((d) => d.id) },
    },
    data: { status: 'closed' },
  });

  await prisma.dropEvent.createMany({
    data: expired.map((d) => ({
      dropId: d.id,
      eventType: 'auto_closed',
      metadata: JSON.stringify({ reason: 'saleEndsAt_passed' }),
    })),
  });

  return { closed: expired.length };
}

/**
 * Promote scheduled Drops whose publishAt has arrived.
 */
async function autoPublishScheduledDrops(prisma) {
  const now = new Date();
  const ready = await prisma.drop.findMany({
    where: {
      status: 'scheduled',
      publishAt: { lte: now },
    },
    select: { id: true },
  });

  if (ready.length === 0) return { published: 0 };

  await prisma.drop.updateMany({
    where: { id: { in: ready.map((d) => d.id) } },
    data: { status: 'live' },
  });

  await prisma.dropEvent.createMany({
    data: ready.map((d) => ({
      dropId: d.id,
      eventType: 'auto_published',
      metadata: JSON.stringify({ reason: 'publishAt_reached' }),
    })),
  });

  return { published: ready.length };
}

/**
 * Get a single Drop by id or slug (public-safe fields for non-owners).
 */
async function getDropByIdOrSlug(prisma, identifier, { viewerId = null } = {}) {
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      identifier
    );

  const drop = await prisma.drop.findFirst({
    where: isUuid ? { id: identifier } : { slug: identifier },
    include: {
      assets: {
        orderBy: { sortOrder: 'asc' },
      },
      creator: {
        select: {
          id: true,
          fullName: true,
          username: true,
          profilePicture: true,
          primarySkill: true,
        },
      },
      _count: {
        select: { purchases: true },
      },
    },
  });

  if (!drop) return { success: false, error: 'Drop not found', status: 404 };

  // Hide draft/suspended/removed from non-owners/non-admins
  const isOwner = viewerId && drop.creatorId === viewerId;
  if (!isOwner && !['live', 'closed', 'scheduled'].includes(drop.status)) {
    return { success: false, error: 'Drop not found', status: 404 };
  }

  // Strip private asset storage keys for non-entitled viewers
  const entitled = viewerId
    ? await prisma.dropEntitlement.findFirst({
        where: { buyerId: viewerId, dropId: drop.id, status: 'active' },
        select: { id: true },
      })
    : null;

  const safeAssets = (drop.assets || []).map((asset) => {
    if (asset.accessLevel === 'private' && !entitled && !isOwner) {
      return {
        id: asset.id,
        fileName: asset.fileName,
        contentType: asset.contentType,
        fileSize: asset.fileSize,
        assetType: asset.assetType,
        accessLevel: asset.accessLevel,
        sortOrder: asset.sortOrder,
        // no storageKey
      };
    }
    return asset;
  });

  return {
    success: true,
    drop: {
      ...drop,
      assets: safeAssets,
      onSale: isDropOnSale(drop),
      hasAccess: !!entitled || isOwner,
    },
  };
}

/**
 * List public live Drops.
 */
async function listPublicDrops(prisma, { page = 1, limit = 12, category, search } = {}) {
  // Opportunistically run lifecycle transitions
  await Promise.all([
    autoCloseExpiredDrops(prisma),
    autoPublishScheduledDrops(prisma),
  ]);

  const where = {
    status: { in: ['live', 'closed'] }, // closed still visible for buyers/history
  };

  // Prefer showing currently on-sale first; still list recently closed
  if (category) where.category = category;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.drop.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            fullName: true,
            username: true,
            profilePicture: true,
          },
        },
        _count: { select: { purchases: true } },
      },
      orderBy: [{ status: 'asc' }, { publishAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.drop.count({ where }),
  ]);

  return {
    success: true,
    drops: items.map((d) => ({
      ...d,
      onSale: isDropOnSale(d),
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * List Drops owned by a creator.
 */
async function listCreatorDrops(prisma, creatorId, { page = 1, limit = 20, status } = {}) {
  const where = { creatorId };
  if (status) where.status = status;

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.drop.findMany({
      where,
      include: {
        assets: true,
        _count: { select: { purchases: true, entitlements: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.drop.count({ where }),
  ]);

  return {
    success: true,
    drops: items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

module.exports = {
  makeSlug,
  toKobo,
  isDropOnSale,
  createDrop,
  updateDrop,
  publishDrop,
  closeDrop,
  autoCloseExpiredDrops,
  autoPublishScheduledDrops,
  getDropByIdOrSlug,
  listPublicDrops,
  listCreatorDrops,
};
