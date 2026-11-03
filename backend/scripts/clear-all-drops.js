/**
 * clear-all-drops.js
 *
 * HARD DELETE of all Drops and related drop data.
 * Does NOT delete users, bank accounts, gigs, messages, or auth data.
 *
 * Deletes (in FK-safe order):
 *   drop_transactions, drop_entitlements, drop_purchases,
 *   drop_likes, drop_interactions, drop_engagement_stats,
 *   drop_events, drop_assets, drops,
 *   creator_payouts (sale payouts history)
 * Resets creator_balances counters to 0.
 *
 * Media files in R2 are NOT deleted by this script (orphaned keys may remain).
 *
 * Usage (from backend/ with production DATABASE_URL):
 *   CONFIRM_CLEAR_DROPS=YES node scripts/clear-all-drops.js
 */

'use strict';

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  if (process.env.CONFIRM_CLEAR_DROPS !== 'YES') {
    console.error('Refusing to run. Set CONFIRM_CLEAR_DROPS=YES to wipe all drops.');
    process.exit(1);
  }

  console.log('Starting drop data wipe…');

  const before = {
    drops: await prisma.drop.count(),
    assets: await prisma.dropAsset.count(),
    purchases: await prisma.dropPurchase.count(),
    entitlements: await prisma.dropEntitlement.count(),
    transactions: await prisma.dropTransaction.count(),
    likes: await prisma.dropLike.count(),
    interactions: await prisma.dropInteraction.count(),
    engagement: await prisma.dropEngagementStats.count(),
    events: await prisma.dropEvent.count(),
    payouts: await prisma.creatorPayout.count(),
    balances: await prisma.creatorBalance.count(),
  };
  console.log('Before:', before);

  // Order respects Restrict FKs on purchases/entitlements → drop
  const deleted = {};

  deleted.transactions = (await prisma.dropTransaction.deleteMany({})).count;
  deleted.entitlements = (await prisma.dropEntitlement.deleteMany({})).count;
  deleted.purchases = (await prisma.dropPurchase.deleteMany({})).count;
  deleted.likes = (await prisma.dropLike.deleteMany({})).count;
  deleted.interactions = (await prisma.dropInteraction.deleteMany({})).count;
  deleted.engagement = (await prisma.dropEngagementStats.deleteMany({})).count;
  deleted.events = (await prisma.dropEvent.deleteMany({})).count;
  deleted.assets = (await prisma.dropAsset.deleteMany({})).count;
  deleted.drops = (await prisma.drop.deleteMany({})).count;

  // Sale payout history + ledger counters tied to drops
  deleted.payouts = (await prisma.creatorPayout.deleteMany({})).count;
  const balanceReset = await prisma.creatorBalance.updateMany({
    data: {
      pendingBalance: 0,
      availableBalance: 0,
      paidBalance: 0,
    },
  });
  deleted.balancesReset = balanceReset.count;

  const after = {
    drops: await prisma.drop.count(),
    assets: await prisma.dropAsset.count(),
    purchases: await prisma.dropPurchase.count(),
    entitlements: await prisma.dropEntitlement.count(),
    transactions: await prisma.dropTransaction.count(),
    likes: await prisma.dropLike.count(),
    interactions: await prisma.dropInteraction.count(),
    engagement: await prisma.dropEngagementStats.count(),
    events: await prisma.dropEvent.count(),
    payouts: await prisma.creatorPayout.count(),
  };

  console.log('Deleted counts:', deleted);
  console.log('After:', after);
  console.log('Done. Users and bank accounts were not touched.');
}

main()
  .catch((err) => {
    console.error('Wipe failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
