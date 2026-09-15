const PERIOD_DAYS = { '7d': 7, '30d': 30, '90d': 90, all: null };

function parsePeriod(raw) {
  const key = String(raw || '30d').toLowerCase();
  const known = Object.prototype.hasOwnProperty.call(PERIOD_DAYS, key);
  const periodKey = known ? key : '30d';
  const days = PERIOD_DAYS[periodKey];
  const since = days == null ? null : new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return { key: periodKey, days, since };
}

function createdSince(since) {
  return since ? { createdAt: { gte: since } } : {};
}

module.exports = { PERIOD_DAYS, parsePeriod, createdSince };
