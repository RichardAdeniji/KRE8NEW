/**
 * Throttle auto-close / auto-publish / draft purge so list + ranked feed
 * do not run full table work on every request.
 */

const { purgeStaleDraftDrops } = require('./purgeStaleDraftDrops');

const LIFECYCLE_INTERVAL_MS = 60 * 1000;

let lastRunAt = 0;
let inFlight = null;

async function runDropLifecycleThrottled(prisma, {
  autoCloseExpiredDrops,
  autoPublishScheduledDrops,
} = {}) {
  if (!prisma || typeof autoCloseExpiredDrops !== 'function') return;

  const now = Date.now();
  if (now - lastRunAt < LIFECYCLE_INTERVAL_MS) return;

  if (inFlight) {
    try {
      await inFlight;
    } catch (_) {
      /* ignore */
    }
    return;
  }

  lastRunAt = now;
  inFlight = Promise.all([
    autoCloseExpiredDrops(prisma).catch(() => null),
    typeof autoPublishScheduledDrops === 'function'
      ? autoPublishScheduledDrops(prisma).catch(() => null)
      : Promise.resolve(null),
    purgeStaleDraftDrops(prisma).catch(() => null),
  ]).finally(() => {
    inFlight = null;
  });

  await inFlight;
}

module.exports = {
  runDropLifecycleThrottled,
  LIFECYCLE_INTERVAL_MS,
};
