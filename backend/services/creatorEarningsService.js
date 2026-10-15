/**
 * KRE8 Drops — Creator earnings & sales helpers
 */

/**
 * Get or create the balance row for a creator.
 */
async function getOrCreateBalance(prisma, creatorId) {
  let balance = await prisma.creatorBalance.findUnique({
    where: { creatorId },
  });

  if (!balance) {
    balance = await prisma.creatorBalance.create({
      data: {
        creatorId,
        pendingBalance: 0,
        availableBalance: 0,
        paidBalance: 0,
      },
    });
  }

  return balance;
}

/**
 * Earnings overview for a creator.
 */
async function getEarningsOverview(prisma, creatorId) {
  const balance = await getOrCreateBalance(prisma, creatorId);

  // Aggregate from ledger for sanity check / display
  const salesAgg = await prisma.dropTransaction.aggregate({
    where: {
      purchase: {
        drop: { creatorId },
        paymentStatus: 'success',
      },
    },
    _sum: {
      grossAmount: true,
      commissionAmount: true,
      creatorNet: true,
      processingFee: true,
    },
    _count: true,
  });

  const refundedCount = await prisma.dropPurchase.count({
    where: {
      drop: { creatorId },
      paymentStatus: 'refunded',
    },
  });

  return {
    success: true,
    balance: {
      pendingBalance: balance.pendingBalance,
      availableBalance: balance.availableBalance,
      paidBalance: balance.paidBalance,
      // convenience totals in kobo
      totalEarned: balance.pendingBalance + balance.availableBalance + balance.paidBalance,
    },
    lifetime: {
      salesCount: salesAgg._count || 0,
      grossAmount: salesAgg._sum.grossAmount || 0,
      commissionAmount: salesAgg._sum.commissionAmount || 0,
      processingFee: salesAgg._sum.processingFee || 0,
      creatorNet: salesAgg._sum.creatorNet || 0,
      refundedCount,
    },
    currency: 'NGN',
  };
}

/**
 * Paginated sales list for a creator.
 */
async function listCreatorSales(prisma, creatorId, { page = 1, limit = 20, dropId } = {}) {
  const skip = (page - 1) * limit;

  const where = {
    paymentStatus: 'success',
    drop: { creatorId },
  };
  if (dropId) where.dropId = dropId;

  const [items, total] = await Promise.all([
    prisma.dropPurchase.findMany({
      where,
      include: {
        drop: {
          select: {
            id: true,
            title: true,
            slug: true,
            coverImage: true,
          },
        },
        buyer: {
          select: {
            id: true,
            fullName: true,
            username: true,
            profilePicture: true,
          },
        },
        transaction: {
          select: {
            grossAmount: true,
            commissionAmount: true,
            commissionRate: true,
            processingFee: true,
            creatorNet: true,
            currency: true,
          },
        },
        entitlement: {
          select: {
            status: true,
            grantedAt: true,
          },
        },
      },
      orderBy: { paidAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.dropPurchase.count({ where }),
  ]);

  return {
    success: true,
    sales: items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Per-drop sales summary for a creator.
 */
async function getSalesSummaryByDrop(prisma, creatorId) {
  const drops = await prisma.drop.findMany({
    where: { creatorId },
    select: {
      id: true,
      title: true,
      slug: true,
      coverImage: true,
      status: true,
      price: true,
      currency: true,
      _count: {
        select: {
          purchases: {
            where: { paymentStatus: 'success' },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Attach net earnings per drop from ledger
  const dropIds = drops.map((d) => d.id);
  const nets = await prisma.dropTransaction.groupBy({
    by: ['purchaseId'],
    where: {
      purchase: {
        dropId: { in: dropIds },
        paymentStatus: 'success',
      },
    },
    _sum: {
      creatorNet: true,
      grossAmount: true,
      commissionAmount: true,
    },
  });

  // Map purchaseId → dropId
  const purchases = await prisma.dropPurchase.findMany({
    where: {
      dropId: { in: dropIds },
      paymentStatus: 'success',
    },
    select: { id: true, dropId: true },
  });
  const purchaseToDrop = Object.fromEntries(purchases.map((p) => [p.id, p.dropId]));

  const byDrop = {};
  for (const row of nets) {
    const dId = purchaseToDrop[row.purchaseId];
    if (!dId) continue;
    if (!byDrop[dId]) {
      byDrop[dId] = { creatorNet: 0, grossAmount: 0, commissionAmount: 0 };
    }
    byDrop[dId].creatorNet += row._sum.creatorNet || 0;
    byDrop[dId].grossAmount += row._sum.grossAmount || 0;
    byDrop[dId].commissionAmount += row._sum.commissionAmount || 0;
  }

  const summary = drops.map((d) => ({
    ...d,
    salesCount: d._count.purchases,
    earnings: byDrop[d.id] || {
      creatorNet: 0,
      grossAmount: 0,
      commissionAmount: 0,
    },
  }));

  return { success: true, drops: summary };
}

module.exports = {
  getOrCreateBalance,
  getEarningsOverview,
  listCreatorSales,
  getSalesSummaryByDrop,
};
