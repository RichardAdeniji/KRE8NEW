/**
 * Post-score diversity: limit creator runs and inject exploration slots.
 */

const { DIVERSITY } = require('./rankingConfig');

/**
 * @param {Array<{ drop: object, score: number }>} ranked
 * @param {{ maxConsecutiveSameCreator?: number, maxSameCreatorInFirst10?: number }} opts
 */
function applyDiversity(ranked, opts = {}) {
  const maxConsec =
    opts.maxConsecutiveSameCreator ?? DIVERSITY.maxConsecutiveSameCreator;
  const maxFirst10 = opts.maxSameCreatorInFirst10 ?? DIVERSITY.maxSameCreatorInFirst10;

  if (!ranked || ranked.length <= 1) return ranked || [];

  const remaining = ranked.slice();
  const result = [];
  const first10Counts = Object.create(null);

  while (remaining.length > 0) {
    let pickedIdx = -1;
    for (let i = 0; i < remaining.length; i++) {
      const item = remaining[i];
      const creatorId = item.drop.creatorId || (item.drop.creator && item.drop.creator.id) || '';

      // consecutive limit
      let consecOk = true;
      if (result.length > 0 && maxConsec > 0) {
        let run = 0;
        for (let j = result.length - 1; j >= 0; j--) {
          const prevId =
            result[j].drop.creatorId || (result[j].drop.creator && result[j].drop.creator.id) || '';
          if (prevId === creatorId) run += 1;
          else break;
        }
        if (run >= maxConsec) consecOk = false;
      }

      // first-10 concentration
      let first10Ok = true;
      if (result.length < 10 && maxFirst10 > 0 && creatorId) {
        const c = first10Counts[creatorId] || 0;
        if (c >= maxFirst10) first10Ok = false;
      }

      if (consecOk && first10Ok) {
        pickedIdx = i;
        break;
      }
    }

    if (pickedIdx < 0) {
      // pool too constrained — take best remaining
      pickedIdx = 0;
    }

    const [chosen] = remaining.splice(pickedIdx, 1);
    result.push(chosen);
    if (result.length <= 10) {
      const cid =
        chosen.drop.creatorId || (chosen.drop.creator && chosen.drop.creator.id) || '';
      if (cid) first10Counts[cid] = (first10Counts[cid] || 0) + 1;
    }
  }

  return result;
}

/**
 * Filter out drop IDs the user recently saw (when exposure history exists).
 */
function filterRecentExposures(ranked, recentIds, window = DIVERSITY.recentExposureWindow) {
  if (!recentIds || !recentIds.length) return ranked;
  const set = new Set(recentIds.slice(0, window));
  const filtered = ranked.filter((r) => !set.has(r.drop.id));
  // If filtering emptied the list, fall back to original
  return filtered.length ? filtered : ranked;
}

module.exports = {
  applyDiversity,
  filterRecentExposures,
};
