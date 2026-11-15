/**
 * Admin monitoring for instant creator payouts (Paystack Transfers).
 * Money path: sale → credit availableBalance → transfer to saved recipient → webhook finalizes.
 */

const { requestPayout, failPayout } = require('./walletService');

async function getPayoutDashboard(prisma) {
  const [
    balanceAgg,
    awaitingCreators,
    missingBank,
    recentPayouts,
    failedPayouts,
    statusCounts,
  ] = await Promise.all([
    prisma.creatorBalance.aggregate({
      _sum: {
        availableBalance: true,
        paidBalance: true,
        pendingBalance: true,
      },
    }),
    prisma.creatorBalance.findMany({
      where: { availableBalance: { gt: 0 } },
      orderBy: { availableBalance: 'desc' },
      take: 50,
      include: {
        creator: {
          select: {
            id: true,
            fullName: true,
            username: true,
            email: true,
            creatorBankAccount: {
              select: {
                bankName: true,
                accountName: true,
                accountNumber: true,
                isVerified: true,
                paystackRecipientCode: true,
              },
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        creatorBalance: { availableBalance: { gt: 0 } },
        OR: [
          { creatorBankAccount: null },
          { creatorBankAccount: { paystackRecipientCode: null } },
          { creatorBankAccount: { isVerified: false } },
        ],
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        creatorBalance: {
          select: { availableBalance: true, paidBalance: true },
        },
        creatorBankAccount: {
          select: {
            isVerified: true,
            paystackRecipientCode: true,
            bankName: true,
          },
        },
      },
      take: 50,
    }),
    prisma.creatorPayout.findMany({
      orderBy: { createdAt: 'desc' },
      take: 40,
      include: {
        creator: {
          select: { id: true, fullName: true, username: true, email: true },
        },
      },
    }),
    prisma.creatorPayout.findMany({
      where: { status: 'failed' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        creator: {
          select: { id: true, fullName: true, username: true, email: true },
        },
      },
    }),
    prisma.creatorPayout.groupBy({
      by: ['status'],
      _count: true,
      _sum: { amount: true },
    }),
  ]);

  const byStatus = {};
  for (const row of statusCounts) {
    byStatus[row.status] = {
      count: row._count,
      amountKobo: row._sum.amount || 0,
    };
  }

  const awaiting = awaitingCreators.map((row) => {
    const bank = row.creator?.creatorBankAccount;
    const recipientReady = !!(bank && bank.paystackRecipientCode && bank.isVerified);
    return {
      creatorId: row.creatorId,
      fullName: row.creator?.fullName,
      username: row.creator?.username,
      email: row.creator?.email,
      availableBalance: row.availableBalance,
      paidBalance: row.paidBalance,
      bank: bank
        ? {
            bankName: bank.bankName,
            accountName: bank.accountName,
            accountNumberMasked: bank.accountNumber
              ? `****${String(bank.accountNumber).slice(-4)}`
              : null,
            isVerified: bank.isVerified,
            payoutReady: recipientReady,
          }
        : null,
      canPayout: recipientReady && row.availableBalance > 0,
    };
  });

  return {
    success: true,
    mode: 'instant',
    totals: {
      availableBalanceKobo: balanceAgg._sum.availableBalance || 0,
      paidBalanceKobo: balanceAgg._sum.paidBalance || 0,
      pendingBalanceKobo: balanceAgg._sum.pendingBalance || 0,
    },
    payoutStatus: byStatus,
    awaitingCreators: awaiting,
    missingBankOrRecipient: missingBank.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      email: u.email,
      availableBalance: u.creatorBalance?.availableBalance || 0,
      bankStatus: !u.creatorBankAccount
        ? 'none'
        : !u.creatorBankAccount.paystackRecipientCode
          ? 'no_recipient'
          : !u.creatorBankAccount.isVerified
            ? 'unverified'
            : 'ok',
    })),
    recentPayouts: recentPayouts.map(mapPayout),
    failedPayouts: failedPayouts.map(mapPayout),
  };
}

function mapPayout(p) {
  return {
    id: p.id,
    creatorId: p.creatorId,
    creator: p.creator
      ? {
          id: p.creator.id,
          fullName: p.creator.fullName,
          username: p.creator.username,
          email: p.creator.email,
        }
      : null,
    amount: p.amount,
    currency: p.currency,
    status: p.status,
    providerReference: p.providerReference,
    failureReason: p.failureReason,
    accountName: p.accountName,
    accountNumberMasked: p.accountNumber
      ? `****${String(p.accountNumber).slice(-4)}`
      : null,
    processedAt: p.processedAt,
    createdAt: p.createdAt,
  };
}

/**
 * Retry a failed payout by paying current available balance for that creator
 * (or the failed amount if still available). Uses unique transfer reference.
 */
async function retryFailedPayout(prisma, payoutId, { adminId } = {}) {
  const failed = await prisma.creatorPayout.findUnique({
    where: { id: payoutId },
  });
  if (!failed) {
    return { success: false, error: 'Payout not found', status: 404 };
  }
  if (failed.status !== 'failed') {
    return {
      success: false,
      error: 'Only failed payouts can be retried',
      status: 400,
    };
  }

  const open = await prisma.creatorPayout.findFirst({
    where: {
      creatorId: failed.creatorId,
      status: { in: ['pending', 'processing'] },
    },
  });
  if (open) {
    return {
      success: false,
      error: 'Creator already has a payout in progress',
      status: 400,
    };
  }

  const result = await requestPayout(prisma, failed.creatorId, {
    amountKobo: failed.amount,
    allowConcurrent: false,
    reason: `KRE8 admin retry of payout ${failed.id.slice(0, 8)}`,
  });

  if (result.success) {
    console.log(
      `[admin payout retry] admin=${adminId || 'n/a'} failed=${payoutId} → new=${result.payout?.id}`
    );
  }

  return result;
}

/**
 * Pay out a creator's full available balance (admin-triggered instant send).
 */
async function adminPayoutCreator(prisma, creatorId, { adminId } = {}) {
  const result = await requestPayout(prisma, creatorId, {
    allowConcurrent: false,
    reason: 'KRE8 admin-triggered instant payout',
  });
  if (result.success) {
    console.log(
      `[admin payout] admin=${adminId || 'n/a'} creator=${creatorId} amount=${result.payout?.amount}`
    );
  }
  return result;
}

module.exports = {
  getPayoutDashboard,
  retryFailedPayout,
  adminPayoutCreator,
  failPayout,
};
