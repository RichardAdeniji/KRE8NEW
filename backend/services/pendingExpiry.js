/** Payment attempts still unconfirmed after 30 minutes are marked failed. */
const PENDING_TTL_MS = 30 * 60 * 1000;

async function expirePendingPayments(prisma) {
  // updatedAt, not createdAt: a retry reuses the same purchase row
  const where = { paymentStatus: 'pending', updatedAt: { lt: new Date(Date.now() - PENDING_TTL_MS) } };
  await prisma.dropPurchase.updateMany({ where, data: { paymentStatus: 'failed' } });
  await prisma.physicalOrder.updateMany({ where, data: { paymentStatus: 'failed', status: 'failed' } });
}

module.exports = { expirePendingPayments, PENDING_TTL_MS };
