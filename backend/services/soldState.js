/**
 * A Drop is "sold" only once money is confirmed: a successful paid digital
 * purchase or a paid framed-print order. Free claims do not count.
 */
async function withSoldFlag(prisma, drops) {
  const ids = drops.map((d) => d.id);
  if (!ids.length) return drops;
  const [digital, physical] = await Promise.all([
    prisma.dropPurchase.findMany({
      where: { dropId: { in: ids }, paymentStatus: 'success', amount: { gt: 0 } },
      select: { dropId: true },
    }),
    prisma.physicalOrder
      .findMany({ where: { dropId: { in: ids }, paymentStatus: 'paid' }, select: { dropId: true } })
      .catch(() => []),
  ]);
  const sold = new Set([...digital, ...physical].map((r) => r.dropId));
  return drops.map((d) => ({ ...d, sold: sold.has(d.id) }));
}

module.exports = { withSoldFlag };
