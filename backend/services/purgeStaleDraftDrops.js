/**
 * Remove abandoned Create-Drop drafts that never published.
 * Create flow writes status=draft, then uploads assets, then publish.
 * If the user leaves mid-flow, drafts + assets rows pile up.
 *
 * Safe: drafts cannot have successful purchases (Restrict FKs).
 * R2 objects are left in place (cheap vs scan); DB is the product source of truth.
 */

const DEFAULT_HOURS = 48;
const DEFAULT_BATCH = 40;

async function purgeStaleDraftDrops(prisma, options = {}) {
  if (!prisma) return { purged: 0 };

  const olderThanHours =
    typeof options.olderThanHours === 'number' && options.olderThanHours > 0
      ? options.olderThanHours
      : DEFAULT_HOURS;
  const limit =
    typeof options.limit === 'number' && options.limit > 0
      ? Math.min(options.limit, 100)
      : DEFAULT_BATCH;

  const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000);

  const drafts = await prisma.drop.findMany({
    where: {
      status: 'draft',
      createdAt: { lt: cutoff },
    },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });

  if (!drafts.length) return { purged: 0 };

  const ids = drafts.map((d) => d.id);

  // Child tables with Cascade or optional FKs — clear explicitly for clarity
  await prisma.dropLike.deleteMany({ where: { dropId: { in: ids } } });
  await prisma.dropInteraction.deleteMany({ where: { dropId: { in: ids } } });
  await prisma.dropEngagementStats.deleteMany({ where: { dropId: { in: ids } } });
  await prisma.dropEvent.deleteMany({ where: { dropId: { in: ids } } });
  await prisma.dropAsset.deleteMany({ where: { dropId: { in: ids } } });

  const result = await prisma.drop.deleteMany({
    where: { id: { in: ids }, status: 'draft' },
  });

  if (result.count > 0) {
    console.log(
      `[drafts] purged ${result.count} stale draft Drop(s) older than ${olderThanHours}h`
    );
  }

  return { purged: result.count };
}

module.exports = {
  purgeStaleDraftDrops,
  DEFAULT_HOURS,
  DEFAULT_BATCH,
};
