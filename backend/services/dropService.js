/**
 * KRE8 Drops — Drop lifecycle & CRUD helpers
 */

const { randomUUID } = require('crypto');
const { mediaKind } = require('../utils/mediaKind');
const { runDropLifecycleThrottled } = require('./dropLifecycle');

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

function toKobo(amount, isKobo = false) {
  if (amount === undefined || amount === null || amount === '') return 0;
  const n = Number(amount);
  if (Number.isNaN(n) || n < 0) return 0;
  if (isKobo) return Math.round(n);
  return Math.round(n * 100);
}

function normalizePriceInput(price, priceIsKobo = false) {
  if (price === undefined || price === null || price === '') return 0;
  const n = Number(price);
  if (Number.isNaN(n) || n < 0) return 0;
  return toKobo(n, priceIsKobo);
}

function isFreePrice(price) {
  return !(Number(price) > 0);
}

function isDropOnSale(drop) {
  if (!drop) return false;
  if (drop.status !== 'live') return false;
  const now = new Date();
  if (drop.publishAt && new Date(drop.publishAt) > now) return false;
  if (drop.saleEndsAt && new Date(drop.saleEndsAt) <= now) return false;
  return true;
}

function isImageAsset(a) {
  if (!a) return false;
  if (a.contentType && String(a.contentType).startsWith('image/')) return true;
  const name = String(a.fileName || '').toLowerCase();
  return /\.(jpe?g|png|gif|webp|avif|heic|bmp)$/i.test(name);
}

function isVideoUrl(url) {
  const s = String(url || '').split('?')[0].toLowerCase();
  if (!s) return false;
  return /\.(mp4|webm|mov|m4v|mkv)$/i.test(s) || s.indexOf('/video') !== -1;
}

function pickPrimaryContentAsset(assets = []) {
  const list = Array.isArray(assets) ? assets : [];
  const content =
    list.find((a) => a.assetType === 'content' && mediaKind(a) === 'audio') ||
    list.find((a) => a.assetType === 'content' && mediaKind(a) === 'video') ||
    list.find((a) => a.assetType === 'content') ||
    list.find((a) => a.accessLevel === 'private' && mediaKind(a) === 'audio') ||
    list.find((a) => a.accessLevel === 'private' && mediaKind(a) === 'video') ||
    list.find((a) => mediaKind(a) === 'audio') ||
    list.find((a) => mediaKind(a) === 'video');
  if (!content) return null;
  return {
    id: content.id,
    fileName: content.fileName,
    contentType: content.contentType,
    assetType: content.assetType,
    accessLevel: content.accessLevel,
    mediaKind: mediaKind(content),
    thumbnailUrl: content.thumbnailUrl || null,
  };
}

function pickPhotoAssets(assets = []) {
  const list = Array.isArray(assets) ? assets : [];
  return list
    .filter((a) => isImageAsset(a))
    .map((a) => ({
      id: a.id,
      fileName: a.fileName,
      contentType: a.contentType,
      assetType: a.assetType,
      accessLevel: a.accessLevel,
      sortOrder: a.sortOrder,
      mediaKind: 'image',
      thumbnailUrl: a.thumbnailUrl || null,
    }));
}

function resolveCoverImage(drop, assets = []) {
  if (drop && drop.coverImage && !isVideoUrl(drop.coverImage)) {
    return drop.coverImage;
  }
  const list = Array.isArray(assets) ? assets : [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.thumbnailUrl) return a.thumbnailUrl;
  }
  const photos = pickPhotoAssets(list);
  if (photos.length && drop && drop.coverImage && !isVideoUrl(drop.coverImage)) {
    return drop.coverImage;
  }
  return drop ? (isVideoUrl(drop.coverImage) ? null : drop.coverImage) || null : null;
}

async function createDrop(prisma, creatorId, data) {
  const {
    title,
    description,
    category,
    coverImage,
    price,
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
  if (!rightsConfirmed) {
    return { success: false, error: 'You must confirm content rights before creating a Drop' };
  }

  const priceKobo = normalizePriceInput(price, priceIsKobo);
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

async function updateDrop(prisma, dropId, creatorId, data) {
  const existing = await prisma.drop.findUnique({ where: { id: dropId } });
  if (!existing) return { success: false, error: 'Drop not found', status: 404 };
  if (existing.creatorId !== creatorId) {
    return { success: false, error: 'Not authorized', status: 403 };
  }
  if (existing.status === 'removed') {
    return {
      success: false,
      error: 'Removed Drops cannot be edited',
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
    updateData.price = normalizePriceInput(data.price, data.priceIsKobo);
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

  const hasContent = (existing.assets || []).some(
    (a) => a.assetType === 'content' || a.accessLevel === 'private' || a.assetType === 'cover'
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

  const coverUpdate = {};
  const resolved = resolveCoverImage(existing, existing.assets || []);
  if (resolved && resolved !== existing.coverImage) {
    coverUpdate.coverImage = resolved;
  }

  const drop = await prisma.drop.update({
    where: { id: dropId },
    data: {
      status: newStatus,
      publishAt,
      ...coverUpdate,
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

async function closeDrop(prisma, dropId, actorId, reason = 'closed_by_creator') {
  const existing = await prisma.drop.findUnique({ where: { id: dropId } });
  if (!existing) return { success: false, error: 'Drop not found', status: 404 };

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

async function deleteDrop(prisma, dropId, actorId) {
  const existing = await prisma.drop.findUnique({
    where: { id: dropId },
    include: {
      _count: { select: { purchases: true, entitlements: true } },
    },
  });

  if (!existing) return { success: false, error: 'Drop not found', status: 404 };
  if (existing.creatorId !== actorId) {
    return { success: false, error: 'Not authorized', status: 403 };
  }
  if (existing.status === 'removed') {
    return { success: true, alreadyRemoved: true };
  }

  const sales =
    (existing._count && existing._count.purchases) ||
    (existing._count && existing._count.entitlements) ||
    0;

  if (sales > 0) {
    const drop = await prisma.drop.update({
      where: { id: dropId },
      data: { status: 'removed' },
    });
    await prisma.dropEvent.create({
      data: {
        dropId,
        eventType: 'removed',
        actorId,
        metadata: JSON.stringify({ mode: 'soft', sales }),
      },
    });
    return { success: true, mode: 'soft', drop };
  }

  await prisma.dropEvent.deleteMany({ where: { dropId } });
  await prisma.dropAsset.deleteMany({ where: { dropId } });
  await prisma.drop.delete({ where: { id: dropId } });

  return { success: true, mode: 'hard' };
}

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

  const isOwner = viewerId && drop.creatorId === viewerId;
  if (!isOwner && !['live', 'closed', 'scheduled'].includes(drop.status)) {
    return { success: false, error: 'Drop not found', status: 404 };
  }

  const free = isFreePrice(drop.price);

  const entitled = viewerId
    ? await prisma.dropEntitlement.findFirst({
        where: { buyerId: viewerId, dropId: drop.id, status: 'active' },
        select: { id: true },
      })
    : null;

  const hasAccess = !!entitled || !!isOwner;
  const canStream = hasAccess || free;

  const safeAssets = (drop.assets || []).map((asset) => {
    if (asset.accessLevel === 'private' && !canStream) {
      return {
        id: asset.id,
        fileName: asset.fileName,
        contentType: asset.contentType,
        fileSize: asset.fileSize,
        assetType: asset.assetType,
        accessLevel: asset.accessLevel,
        sortOrder: asset.sortOrder,
        mediaKind: mediaKind(asset),
        thumbnailUrl: asset.thumbnailUrl,
      };
    }
    return {
      ...asset,
      mediaKind: mediaKind(asset),
    };
  });

  const primaryContent = pickPrimaryContentAsset(drop.assets);
  const photos = pickPhotoAssets(drop.assets);
  const coverImage = resolveCoverImage(drop, drop.assets || []) || drop.coverImage;

  return {
    success: true,
    drop: {
      ...drop,
      coverImage,
      assets: safeAssets,
      onSale: isDropOnSale(drop),
      hasAccess,
      isFree: free,
      primaryContent,
      photos,
    },
  };
}

async function applyViewerAccess(prisma, viewerId, drops) {
  const list = Array.isArray(drops) ? drops : [];
  if (!list.length) return list;

  const paidIds = [];
  for (const d of list) {
    if (!d || d.isFree || !d.id) continue;
    const owner =
      viewerId &&
      (d.creatorId === viewerId || (d.creator && d.creator.id === viewerId));
    if (owner) continue;
    paidIds.push(d.id);
  }

  let entitled = new Set();
  if (viewerId && paidIds.length) {
    const rows = await prisma.dropEntitlement.findMany({
      where: { buyerId: viewerId, dropId: { in: paidIds }, status: 'active' },
      select: { dropId: true },
    });
    entitled = new Set(rows.map((r) => r.dropId));
  }

  return list.map((d) => {
    if (!d) return d;
    const owner =
      viewerId &&
      (d.creatorId === viewerId || (d.creator && d.creator.id === viewerId));
    return {
      ...d,
      hasAccess: !!(d.isFree || owner || entitled.has(d.id)),
    };
  });
}

async function listPublicDrops(prisma, { page = 1, limit = 12, category, search, creatorId, viewerId } = {}) {
  await runDropLifecycleThrottled(prisma, {
    autoCloseExpiredDrops,
    autoPublishScheduledDrops,
  });

  const where = {
    status: { in: ['live', 'closed'] },
  };

  if (creatorId) where.creatorId = creatorId;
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
      orderBy: [{ status: 'asc' }, { publishAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.drop.count({ where }),
  ]);

  const mapped = items.map((d) => {
    const free = isFreePrice(d.price);
    const primaryContent = pickPrimaryContentAsset(d.assets);
    const photos = pickPhotoAssets(d.assets);
    const coverImage = resolveCoverImage(d, d.assets || []) || d.coverImage;
    const { assets, ...rest } = d;
    return {
      ...rest,
      coverImage,
      onSale: isDropOnSale(d),
      isFree: free,
      hasAccess: free,
      photos,
      assets: photos.length
        ? photos
        : assets.map((a) => ({
            id: a.id,
            fileName: a.fileName,
            contentType: a.contentType,
            assetType: a.assetType,
            accessLevel: a.accessLevel,
            sortOrder: a.sortOrder,
            thumbnailUrl: a.thumbnailUrl,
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
                thumbnailUrl: primaryContent.thumbnailUrl,
              }
            : null,
    };
  });

  return {
    success: true,
    drops: await applyViewerAccess(prisma, viewerId, mapped),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function listCreatorDrops(prisma, creatorId, { page = 1, limit = 20, status } = {}) {
  const where = {
    creatorId,
    status: status || { not: 'removed' },
  };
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
    drops: items.map((d) => {
      const primaryContent = pickPrimaryContentAsset(d.assets);
      const photos = pickPhotoAssets(d.assets);
      const coverImage = resolveCoverImage(d, d.assets || []) || d.coverImage;
      return {
        ...d,
        coverImage,
        primaryContent,
        photos,
        isFree: isFreePrice(d.price),
        onSale: isDropOnSale(d),
      };
    }),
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
  normalizePriceInput,
  isFreePrice,
  isDropOnSale,
  pickPrimaryContentAsset,
  pickPhotoAssets,
  resolveCoverImage,
  createDrop,
  updateDrop,
  publishDrop,
  closeDrop,
  deleteDrop,
  autoCloseExpiredDrops,
  autoPublishScheduledDrops,
  getDropByIdOrSlug,
  listPublicDrops,
  listCreatorDrops,
  applyViewerAccess,
};
