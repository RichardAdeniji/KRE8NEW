/**
 * Backfill existing Drop video assets from R2 into Cloudflare Stream.
 * Safe to run repeatedly: skips assets that already have streamUid.
 */

const { isStreamConfigured, enqueueFromR2Key, fetchVideoDetails } = require('./cloudflareStream');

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
  let errorCount = 0;

  for (const a of assets) {
    if (!isVideoAsset(a)) continue;
    videoTotal += 1;
    if (a.streamUid) {
      alreadyOnStream += 1;
      if (a.streamStatus === 'ready') ready += 1;
      else if (a.streamStatus === 'error') errorCount += 1;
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
    errorCount,
    needsBackfill,
  };
}

/**
 * Ask Cloudflare for live status of pending Stream UIDs and update DB.
 * Fixes "0 ready" when webhook never fired but encoding finished.
 */
async function syncStreamStatuses(prisma, options = {}) {
  if (!isStreamConfigured()) {
    return {
      success: false,
      status: 400,
      message: 'Cloudflare Stream is not configured',
    };
  }

  const limit = Math.min(Math.max(parseInt(options.limit, 10) || 50, 1), 100);

  const pending = await prisma.dropAsset.findMany({
    where: {
      streamUid: { not: null },
      NOT: { streamStatus: 'ready' },
    },
    take: limit,
    select: {
      id: true,
      streamUid: true,
      streamStatus: true,
      thumbnailUrl: true,
    },
  });

  let checked = 0;
  let becameReady = 0;
  let stillPending = 0;
  let errored = 0;
  const details = [];

  for (const asset of pending) {
    if (!asset.streamUid) continue;
    checked += 1;
    try {
      const live = await fetchVideoDetails(asset.streamUid);
      if (!live) {
        stillPending += 1;
        details.push({ assetId: asset.id, streamUid: asset.streamUid, action: 'no_response' });
        continue;
      }

      if (live.ready) {
        await prisma.dropAsset.update({
          where: { id: asset.id },
          data: {
            streamStatus: 'ready',
            streamReadyAt: new Date(),
            ...(live.thumbnail ? { streamThumbnail: live.thumbnail } : {}),
            ...(!asset.thumbnailUrl && live.thumbnail ? { thumbnailUrl: live.thumbnail } : {}),
          },
        });
        becameReady += 1;
        details.push({ assetId: asset.id, streamUid: asset.streamUid, action: 'ready' });
      } else if (live.state === 'error' || live.error) {
        await prisma.dropAsset.update({
          where: { id: asset.id },
          data: { streamStatus: 'error' },
        });
        errored += 1;
        details.push({
          assetId: asset.id,
          streamUid: asset.streamUid,
          action: 'error',
          error: live.error || live.state,
        });
      } else {
        const nextStatus = live.state || 'pending';
        if (nextStatus !== asset.streamStatus) {
          await prisma.dropAsset.update({
            where: { id: asset.id },
            data: { streamStatus: nextStatus },
          });
        }
        stillPending += 1;
        details.push({
          assetId: asset.id,
          streamUid: asset.streamUid,
          action: 'pending',
          state: live.state,
        });
      }
    } catch (err) {
      stillPending += 1;
      details.push({
        assetId: asset.id,
        streamUid: asset.streamUid,
        action: 'check_failed',
        error: err.message || String(err),
      });
    }
  }

  const stats = await getBackfillStats(prisma);

  return {
    success: true,
    checked,
    becameReady,
    stillPending,
    errored,
    details,
    stats,
  };
}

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

  const stats = await getBackfillStats(prisma);

  return {
    success: true,
    dryRun,
    processed: batch.length,
    enqueued,
    failed,
    skipped: 0,
    results,
    remaining: stats.needsBackfill,
    stats,
  };
}

module.exports = {
  isVideoAsset,
  getBackfillStats,
  backfillBatch,
  syncStreamStatuses,
};
