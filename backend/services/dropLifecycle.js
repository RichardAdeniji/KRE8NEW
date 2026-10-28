/**
 * Throttle auto-close / auto-publish so list + ranked feed do not
 * run two full table scans on every request.
 */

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
  ]).finally(() => {
    inFlight = null;
  });

  await inFlight;
}

module.exports = {
  runDropLifecycleThrottled,
  LIFECYCLE_INTERVAL_MS,
};
