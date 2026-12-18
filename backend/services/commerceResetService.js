/**
 * Commerce reset: delete all Drops (+ purchase graph) and zero creator earnings.
 * Does NOT delete users, bank accounts, gigs, or media objects on R2/Stream.
 *
 * Confirmation phrase (required for live wipe):
 *   WIPE_DROPS_AND_EARNINGS
 */

const CONFIRM_PHRASE = 'WIPE_DROPS_AND_EARNINGS';

async function countCommerce(prisma) {
  const [
    drops,
    dropAssets,
    dropPurchases,
    dropEntitlements,
    dropTransactions,
    dropLikes,
    dropInteractions,
    dropEngagementStats,
    dropEvents,
    creatorBalances,
    creatorPayouts,
    balanceSum,
  ] = await Promise.all([
    prisma.drop.count(),
    prisma.dropAsset.count(),
    prisma.dropPurchase.count(),
    prisma.dropEntitlement.count(),
    prisma.dropTransaction.count(),
    prisma.dropLike.count(),
    prisma.dropInteraction.count(),
    prisma.dropEngagementStats.count(),
    prisma.dropEvent.count(),
    prisma.creatorBalance.count(),
    prisma.creatorPayout.count(),
    prisma.creatorBalance.aggregate({
      _sum: {
        pendingBalance: true,
        availableBalance: true,
        paidBalance: true,
      },
    }),
  ]);

  return {
    drops,
    dropAssets,
    dropPurchases,
    dropEntitlements,
    dropTransactions,
    dropLikes,
    dropInteractions,
    dropEngagementStats,
    dropEvents,
    creatorBalances,
    creatorPayouts,
    balanceTotalsKobo: {
      pending: balanceSum._sum.pendingBalance || 0,
      available: balanceSum._sum.availableBalance || 0,
      paid: balanceSum._sum.paidBalance || 0,
    },
  };
}

/**
 * @param {import('@prisma/client').PrismaClient} prisma
 * @param {{ confirm?: string, dryRun?: boolean, clearPayoutHistory?: boolean }} opts
 */
async function resetCommerce(prisma, opts = {}) {
  const dryRun = !!opts.dryRun;
  const clearPayoutHistory = opts.clearPayoutHistory !== false;
  const confirm = String(opts.confirm || '').trim();

  const before = await countCommerce(prisma);

  if (dryRun) {
    return {
      success: true,
      dryRun: true,
      message: 'Dry run only — no rows deleted',
      before,
      wouldDelete: {
        ...before,
        creatorBalances: 'zeroed (rows kept)',
        creatorPayouts: clearPayoutHistory ? before.creatorPayouts : 0,
      },
    };
  }

  if (confirm !== CONFIRM_PHRASE) {
    return {
      success: false,
      status: 400,
      message: `Confirmation required. Send confirm: "${CONFIRM_PHRASE}"`,
      before,
    };
  }

  const deleted = await prisma.$transaction(async (tx) => {
    // Purchase graph first (Restrict FKs on Drop)
    const dropTransactions = (await tx.dropTransaction.deleteMany({})).count;
    const dropEntitlements = (await tx.dropEntitlement.deleteMany({})).count;
    const dropPurchases = (await tx.dropPurchase.deleteMany({})).count;

    // Engagement / events (cascade also exists, but explicit is clearer)
    const dropLikes = (await tx.dropLike.deleteMany({})).count;
    const dropInteractions = (await tx.dropInteraction.deleteMany({})).count;
    const dropEngagementStats = (await tx.dropEngagementStats.deleteMany({})).count;
    const dropEvents = (await tx.dropEvent.deleteMany({})).count;
    const dropAssets = (await tx.dropAsset.deleteMany({})).count;

    const drops = (await tx.drop.deleteMany({})).count;

    let creatorPayouts = 0;
    if (clearPayoutHistory) {
      creatorPayouts = (await tx.creatorPayout.deleteMany({})).count;
    }

    const balancesZeroed = (
      await tx.creatorBalance.updateMany({
        data: {
          pendingBalance: 0,
          availableBalance: 0,
          paidBalance: 0,
        },
      })
    ).count;

    return {
      dropTransactions,
      dropEntitlements,
      dropPurchases,
      dropLikes,
      dropInteractions,
      dropEngagementStats,
      dropEvents,
      dropAssets,
      drops,
      creatorPayouts,
      balancesZeroed,
    };
  });

  const after = await countCommerce(prisma);

  console.warn('[commerce-reset] completed', {
    deleted,
    after,
    at: new Date().toISOString(),
  });

  return {
    success: true,
    dryRun: false,
    message:
      'All drops and purchase history removed; creator balances zeroed' +
      (clearPayoutHistory ? '; payout history cleared' : ''),
    before,
    deleted,
    after,
    note:
      'R2 objects and Cloudflare Stream videos were NOT deleted. Bank accounts and users were kept.',
  };
}

module.exports = {
  CONFIRM_PHRASE,
  countCommerce,
  resetCommerce,
};
