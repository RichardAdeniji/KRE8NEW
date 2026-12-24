/**
 * KRE8 Drops — Drop lifecycle & CRUD helpers
 * Physical: seller sets one fixed print size + optional framed-print price.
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

function resolvePhysicalSizeCodes(physicalEnabled, physicalSizeCode, physicalSizeCodes) {
  if (!physicalEnabled) return null;
  let size = physicalSizeCode != null ? String(physicalSizeCode).trim().toUpperCase() : '';
  if (!size && physicalSizeCodes != null) {
    const arr = Array.isArray(physicalSizeCodes)
      ? physicalSizeCodes
      : String(physicalSizeCodes)
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
    size = arr[0] ? String(arr[0]).toUpperCase() : '';
  }
  if (!size) size = 'A3';
  return JSON.stringify([size]);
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
    physicalEnabled = false,
    physicalPrice,
    physicalPriceIsKobo = false,
    physicalSizeCode,
    physicalSizeCodes,
  } = data;

  if (!title || !description || !category) {
    return { success: false, error: 'title, description and category are required' };
  }
  if (!rightsConfirmed) {
    return { success: false, error: 'You must confirm content rights before creating a Drop' };
  }

  const priceKobo = normalizePriceInput(price, priceIsKobo);
  const physicalPriceKobo =
    physicalPrice === undefined || physicalPrice === null || physicalPrice === ''
      ? null
      : normalizePriceInput(physicalPrice, physicalPriceIsKobo);
  const sizeCodesJson = resolvePhysicalSizeCodes(
    !!physicalEnabled,
    physicalSizeCode,
    physicalSizeCodes
  );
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
      physicalEnabled: !!physicalEnabled,
      physicalPrice: physicalEnabled ? physicalPriceKobo : null,
      physicalSizeCodes: sizeCodesJson,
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
      metadata: JSON.stringify({ title: drop.title, priceKobo, physicalEnabled: !!physicalEnabled }),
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
    return { success: false, error: 'Removed Drops cannot be edited', status: 400 };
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
  if (data.physicalEnabled !== undefined) {
    updateData.physicalEnabled = !!data.physicalEnabled;
  }
  if (data.physicalPrice !== undefined) {
    updateData.physicalPrice =
      data.physicalPrice === null || data.physicalPrice === ''
        ? null
        : normalizePriceInput(data.physicalPrice, data.physicalPriceIsKobo);
  }
  if (data.physicalSizeCode !== undefined || data.physicalSizeCodes !== undefined) {
    updateData.physicalSizeCodes = resolvePhysicalSizeCodes(
      true,
      data.physicalSizeCode,
      data.physicalSizeCodes
    );
  }
  if (updateData.physicalEnabled === false) {
    updateData.physicalPrice = null;
    updateData.physicalSizeCodes = null;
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

// Re-export remaining lifecycle from previous module pattern —
// keep publish/close/delete/list via requiring original methods below.
const core = require('./dropService.core');
module.exports = {
  ...core,
  createDrop,
  updateDrop,
  makeSlug,
  toKobo,
  normalizePriceInput,
  isFreePrice,
  isDropOnSale,
};
