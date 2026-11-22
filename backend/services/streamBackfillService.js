/**
 * Backfill existing Drop video assets from R2 into Cloudflare Stream.
 * Safe to run repeatedly: skips assets that already have streamUid.
 */

const { isStreamConfigured, enqueueFromR2Key } = require('./cloudflareStream');

function isVideoAsset(asset) {
  const mime = String(asset.contentType || '').toLowerCase();
  if (mime.startsWith('video/')) return true;
  const name = String(asset.fileName || '').toLowerCase();
  if (/\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(name)) return true;
  if (String(asset.assetType || '').toLowerCase() === 'video') return true;
  return false;
}

function hasStorageKey(asset) {
  return !!(asset && asset.storageKey && String(asset.storageKey).trim());
}

async function getBackfillStats(prisma) {
  const assets = await prisma.dropAsset.findMany({
    select: {
      id: true,
      contentType: true,
      fileName: true,
      assetType: true,
      streamUid: true,
      streamStatus: true,
      storageKey: true,
    },
  });

  let videoTotal = 0;
  let alreadyOnStream = 0;
  let ready = 0;
  let pending = 0;
  let needsBackfill = 0;

  for (const a of assets) {
    if (!isVideoAsset(a)) continue;
    videoTotal += 1;
    if (a.streamUid) {
      alreadyOnStream += 1;
      if (a.streamStatus === 'ready') ready += 1;
      else pending += 1;
    } else if (hasStorageKey(a)) {
      needsBackfill += 1;
    }
  }

  return {
    success: true,
    streamConfigured: isStreamConfigured(),
    videoTotal,
    alreadyOnStream,
    ready,
    pending,
    needsBackfill,
  };
}

/**
 * Process up to `limit` videos that have no streamUid yet.
 * @param {object} options
 * @param {number} [options.limit=10]
 * @param {boolean} [options.dryRun=false]
 * @param {number} [options.delayMs=400] pause between Stream API calls
 */
async function backfillBatch(prisma, options = {}) {
  if (!isStreamConfigured()) {
    return {
      success: false,
      status: 400,
      message: 'Cloudflare Stream is not configured (missing env vars)',
    };
  }

  const limit = Math.min(Math.max(parseInt(options.limit, 10) || 10, 1), 50);
  const dryRun = !!options.dryRun;
  const delayMs = Math.min(Math.max(parseInt(options.delayMs, 10) || 400, 0), 5000);

  // Do not use Prisma null filters on String fields — this Prisma version rejects them.
  // Query by streamUid + video heuristics, then require storageKey in JS.
  const candidates = await prisma.dropAsset.findMany({
    where: {
      streamUid: null,
      OR: [
        { contentType: { startsWith: 'video/' } },
        { fileName: { contains: '.mp4' } },
        { fileName: { contains: '.mov' } },
        { fileName: { contains: '.webm' } },
        { fileName: { contains: '.m4v' } },
        { fileName: { contains: '.mkv' } },
        { fileName: { contains: '.avi' } },
        { assetType: 'video' },
      ],
    },
    orderBy: { createdAt: 'asc' },
    take: Math.max(limit * 5, 100),
    select: {
      id: true,
      dropId: true,
      storageKey: true,
      fileName: true,
      contentType: true,
      assetType: true,
    },
  });

  const batch = candidates.filter(hasStorageKey).filter(isVideoAsset).slice(0, limit);

  const results = [];
  let enqueued = 0;
  let failed = 0;
  let skipped = 0;

  for (const asset of batch) {
    if (dryRun) {
      results.push({
        assetId: asset.id,
        dropId: asset.dropId,
        fileName: asset.fileName,
        action: 'would_enqueue',
      });
      enqueued += 1;
      continue;
    }

    try {
      const enqueuedResult = await enqueueFromR2Key(asset.storageKey, {
        dropId: asset.dropId,
        assetId: asset.id,
        fileName: asset.fileName,
      });

      if (!enqueuedResult || !enqueuedResult.uid) {
        failed += 1;
        results.push({
          assetId: asset.id,
          dropId: asset.dropId,
          fileName: asset.fileName,
          action: 'failed',
          error: 'Stream copy returned no uid',
        });
        continue;
      }

      await prisma.dropAsset.update({
        where: { id: asset.id },
        data: {
          streamUid: enqueuedResult.uid,
          streamStatus: enqueuedResult.status === 'ready' ? 'ready' : 'pending',
          ...(enqueuedResult.thumbnail ? { streamThumbnail: enqueuedResult.thumbnail } : {}),
          ...(enqueuedResult.status === 'ready' ? { streamReadyAt: new Date() } : {}),
        },
      });

      enqueued += 1;
      results.push({
        assetId: asset.id,
        dropId: asset.dropId,
        fileName: asset.fileName,
        action: 'enqueued',
        streamUid: enqueuedResult.uid,
        streamStatus: enqueuedResult.status === 'ready' ? 'ready' : 'pending',
      });
    } catch (err) {
      failed += 1;
      results.push({
        assetId: asset.id,
        dropId: asset.dropId,
        fileName: asset.fileName,
        action: 'failed',
        error: err.message || String(err),
      });
    }

    if (delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  if (batch.length === 0) skipped = 0;

  const stats = await getBackfillStats(prisma);

  return {
    success: true,
    dryRun,
    processed: batch.length,
    enqueued,
    failed,
    skipped,
    results,
    remaining: stats.needsBackfill,
    stats,
  };
}

module.exports = {
  isVideoAsset,
  getBackfillStats,
  backfillBatch,
};
