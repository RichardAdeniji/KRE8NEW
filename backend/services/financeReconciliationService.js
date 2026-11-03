/**
 * Compare Paystack settlement balance with KRE8 internal money state.
 *
 * Paystack holds real Naira. KRE8 tracks:
 *   - creator availableBalance / pendingBalance (owed to creators)
 *   - processing payouts (already deducted from available, not yet paid)
 *   - lifetime commissions and creator nets from DropTransaction
 *
 * Healthy: Paystack balance >= sum of creator liabilities still on platform.
 * Gaps can mean failed webhooks, manual Paystack withdrawals, or refunds.
 */

const axios = require('axios');

const PAYSTACK_BASE = 'https://api.paystack.co';

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error('PAYSTACK_SECRET_KEY is not configured');
  return key;
}

async function fetchPaystackBalance() {
  const res = await axios.get(`${PAYSTACK_BASE}/balance`, {
    headers: { Authorization: `Bearer ${getSecretKey()}` },
    timeout: 15000,
  });
  const rows = res.data?.data || [];
  const ngn = rows.find((r) => String(r.currency).toUpperCase() === 'NGN') || rows[0];
  return {
    raw: rows,
    currency: ngn?.currency || 'NGN',
    balance: Math.round(Number(ngn?.balance) || 0),
  };
}

async function getKre8MoneySnapshot(prisma) {
  const [balanceAgg, payoutOpen, salesAgg, successPurchases, failedPayouts] = await Promise.all([
    prisma.creatorBalance.aggregate({
      _sum: {
        availableBalance: true,
        pendingBalance: true,
        paidBalance: true,
      },
      _count: true,
    }),
    prisma.creatorPayout.aggregate({
      where: { status: { in: ['pending', 'processing'] } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.dropTransaction.aggregate({
      where: {
        purchase: { paymentStatus: 'success' },
      },
      _sum: {
        grossAmount: true,
        commissionAmount: true,
        creatorNet: true,
        processingFee: true,
      },
      _count: true,
    }),
    prisma.dropPurchase.aggregate({
      where: { paymentStatus: 'success', amount: { gt: 0 } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.creatorPayout.aggregate({
      where: { status: 'failed' },
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  const available = Math.round(Number(balanceAgg._sum.availableBalance) || 0);
  const pending = Math.round(Number(balanceAgg._sum.pendingBalance) || 0);
  const paid = Math.round(Number(balanceAgg._sum.paidBalance) || 0);
  const processingPayouts = Math.round(Number(payoutOpen._sum.amount) || 0);

  // Still owed to creators on-platform (not yet confirmed paid out)
  const creatorLiability = available + pending + processingPayouts;

  const lifetimeGross = Math.round(Number(salesAgg._sum.grossAmount) || 0);
  const lifetimeCommission = Math.round(Number(salesAgg._sum.commissionAmount) || 0);
  const lifetimeCreatorNet = Math.round(Number(salesAgg._sum.creatorNet) || 0);
  const lifetimeFees = Math.round(Number(salesAgg._sum.processingFee) || 0);
  const chargedBuyers = Math.round(Number(successPurchases._sum.amount) || 0);

  return {
    creatorBalances: {
      available,
      pending,
      paid,
      rowCount: balanceAgg._count || 0,
    },
    openPayouts: {
      amount: processingPayouts,
      count: payoutOpen._count || 0,
    },
    failedPayouts: {
      amount: Math.round(Number(failedPayouts._sum.amount) || 0),
      count: failedPayouts._count || 0,
    },
    lifetimeLedger: {
      salesCount: salesAgg._count || 0,
      grossAmount: lifetimeGross,
      commissionAmount: lifetimeCommission,
      creatorNet: lifetimeCreatorNet,
      processingFee: lifetimeFees,
    },
    successfulCharges: {
      count: successPurchases._count || 0,
      amountChargedBuyers: chargedBuyers,
    },
    creatorLiability,
  };
}

/**
 * Full reconciliation report for admins.
 */
async function reconcilePaystackVsKre8(prisma) {
  const kre8 = await getKre8MoneySnapshot(prisma);
  let paystack;
  try {
    paystack = await fetchPaystackBalance();
  } catch (err) {
    return {
      success: false,
      error: err.response?.data?.message || err.message || 'Could not read Paystack balance',
      kre8,
    };
  }

  const surplus = paystack.balance - kre8.creatorLiability;
  // Soft health: enough cash on Paystack to cover what we still owe creators
  const canCoverCreatorLiability = paystack.balance >= kre8.creatorLiability;

  return {
    success: true,
    at: new Date().toISOString(),
    paystack: {
      currency: paystack.currency,
      balance: paystack.balance,
      balanceNaira: paystack.balance / 100,
    },
    kre8,
    comparison: {
      creatorLiability: kre8.creatorLiability,
      creatorLiabilityNaira: kre8.creatorLiability / 100,
      paystackMinusLiability: surplus,
      paystackMinusLiabilityNaira: surplus / 100,
      canCoverCreatorLiability,
      note:
        'Paystack balance should be at least creatorLiability (available + pending + open payouts). ' +
        'Extra balance may be platform 10% commission still sitting in Paystack, or timing lag. ' +
        'Negative surplus means shortfall — check failed transfers, refunds, or manual withdrawals.',
    },
  };
}

module.exports = {
  fetchPaystackBalance,
  getKre8MoneySnapshot,
  reconcilePaystackVsKre8,
};
