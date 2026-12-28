/**
 * KRE8 Drops — Creator wallet (bank + Paystack Transfer payouts)
 *
 * On each paid sale, entitlementService triggers an auto-transfer of the
 * creator's 90% to their saved bank (when amount ≥ min and bank is set).
 * Manual withdraw remains a fallback for residual balance.
 */

const axios = require('axios');
const { randomUUID } = require('crypto');
const { getOrCreateBalance } = require('./creatorEarningsService');

const PAYSTACK_BASE = 'https://api.paystack.co';

/** Minimum withdrawal / auto-payout in kobo (₦100). Override with DROPS_MIN_WITHDRAWAL_KOBO. */
const MIN_WITHDRAWAL_KOBO = parseInt(process.env.DROPS_MIN_WITHDRAWAL_KOBO || '10000', 10);

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error('PAYSTACK_SECRET_KEY is not configured');
  return key;
}

async function paystack(method, path, body) {
  const res = await axios({
    method,
    url: `${PAYSTACK_BASE}${path}`,
    data: body,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
    },
    timeout: 20000,
  });
  return res.data;
}

async function listBanks() {
  try {
    const data = await paystack('GET', '/bank?country=nigeria&perPage=100');
    if (!data.status) {
      return { success: false, error: data.message || 'Could not load banks' };
    }
    const banks = (data.data || []).map((b) => ({
      name: b.name,
      code: b.code,
      slug: b.slug,
    }));
    return { success: true, banks };
  } catch (err) {
    console.error('Paystack banks error:', err.response?.data || err.message);
    return {
      success: false,
      error: err.response?.data?.message || 'Failed to load banks',
    };
  }
}

async function resolveAccount({ accountNumber, bankCode }) {
  if (!accountNumber || !bankCode) {
    return { success: false, error: 'accountNumber and bankCode are required', status: 400 };
  }
  const clean = String(accountNumber).replace(/\s/g, '');
  if (!/^\d{10}$/.test(clean)) {
    return { success: false, error: 'Account number must be 10 digits', status: 400 };
  }

  try {
    const data = await paystack(
      'GET',
      `/bank/resolve?account_number=${encodeURIComponent(clean)}&bank_code=${encodeURIComponent(bankCode)}`
    );
    if (!data.status || !data.data) {
      return { success: false, error: data.message || 'Could not resolve account', status: 400 };
    }
    return {
      success: true,
      accountNumber: data.data.account_number,
      accountName: data.data.account_name,
      bankId: data.data.bank_id,
    };
  } catch (err) {
    console.error('Paystack resolve error:', err.response?.data || err.message);
    return {
      success: false,
      error: err.response?.data?.message || 'Account resolution failed',
      status: 400,
    };
  }
}

async function saveBankAccount(prisma, creatorId, { bankCode, bankName, accountNumber, accountName }) {
  const resolved = await resolveAccount({ accountNumber, bankCode });
  if (!resolved.success) return resolved;

  const name = accountName?.trim() || resolved.accountName;
  const number = resolved.accountNumber;

  let recipientCode = null;
  try {
    const recip = await paystack('POST', '/transferrecipient', {
      type: 'nuban',
      name,
      account_number: number,
      bank_code: bankCode,
      currency: 'NGN',
    });
    if (recip.status && recip.data?.recipient_code) {
      recipientCode = recip.data.recipient_code;
    }
  } catch (err) {
    console.error('Paystack recipient error:', err.response?.data || err.message);
    return {
      success: false,
      error: err.response?.data?.message || 'Could not register bank with payment provider',
      status: 502,
    };
  }

  const bank = await prisma.creatorBankAccount.upsert({
    where: { creatorId },
    create: {
      id: randomUUID(),
      creatorId,
      bankCode,
      bankName: bankName || null,
      accountNumber: number,
      accountName: name,
      paystackRecipientCode: recipientCode,
      isVerified: true,
    },
    update: {
      bankCode,
      bankName: bankName || null,
      accountNumber: number,
      accountName: name,
      paystackRecipientCode: recipientCode,
      isVerified: true,
    },
  });

  return { success: true, bank };
}

async function getBankAccount(prisma, creatorId) {
  const bank = await prisma.creatorBankAccount.findUnique({
    where: { creatorId },
  });
  return { success: true, bank: bank || null };
}

/**
 * Request payout of available balance to saved bank account.
 * @param {{ amountKobo?: number, allowConcurrent?: boolean, reason?: string }} options
 *   allowConcurrent — true for per-sale auto-payouts (skip single-open-payout lock)
 */
async function requestPayout(prisma, creatorId, { amountKobo, allowConcurrent = false, reason } = {}) {
  const balance = await getOrCreateBalance(prisma, creatorId);
  const bank = await prisma.creatorBankAccount.findUnique({ where: { creatorId } });

  if (!bank || !bank.paystackRecipientCode) {
    return {
      success: false,
      error: 'Add and verify a Nigerian bank account before withdrawing',
      status: 400,
      reason: 'no_bank_account',
    };
  }

  const amount =
    amountKobo === undefined || amountKobo === null
      ? balance.availableBalance
      : Math.round(Number(amountKobo));

  if (!Number.isFinite(amount) || amount <= 0) {
    return { success: false, error: 'Invalid withdrawal amount', status: 400 };
  }
  if (amount < MIN_WITHDRAWAL_KOBO) {
    return {
      success: false,
      error: `Minimum payout is ₦${(MIN_WITHDRAWAL_KOBO / 100).toLocaleString()}`,
      status: 400,
      reason: 'below_minimum',
    };
  }
  if (amount > balance.availableBalance) {
    return {
      success: false,
      error: 'Amount exceeds available balance',
      status: 400,
    };
  }

  if (!allowConcurrent) {
    const open = await prisma.creatorPayout.findFirst({
      where: {
        creatorId,
        status: { in: ['pending', 'processing'] },
      },
    });
    if (open) {
      return {
        success: false,
        error: 'You already have a payout in progress',
        status: 400,
        reason: 'payout_in_progress',
      };
    }
  }

  const reference = `kre8_po_${creatorId.slice(0, 8)}_${randomUUID().slice(0, 10)}`;
  const transferReason = reason || 'KRE8 Drops creator payout';

  const payout = await prisma.$transaction(async (tx) => {
    // Check and deduct in one statement so two withdrawals cannot both spend it
    const deducted = await tx.creatorBalance.updateMany({
      where: { creatorId, availableBalance: { gte: amount } },
      data: { availableBalance: { decrement: amount } },
    });
    if (deducted.count !== 1) {
      throw new Error('INSUFFICIENT');
    }

    return tx.creatorPayout.create({
      data: {
        creatorId,
        amount,
        currency: 'NGN',
        status: 'processing',
        provider: 'paystack',
        providerReference: reference,
        bankCode: bank.bankCode,
        accountNumber: bank.accountNumber,
        accountName: bank.accountName,
      },
    });
  }).catch((err) => {
    if (err.message === 'INSUFFICIENT') {
      return null;
    }
    throw err;
  });

  if (!payout) {
    return { success: false, error: 'Insufficient available balance', status: 400 };
  }

  let transfer;
  try {
    transfer = await paystack('POST', '/transfer', {
      source: 'balance',
      amount,
      reference,
      recipient: bank.paystackRecipientCode,
      reason: transferReason,
    });
  } catch (err) {
    console.error('Paystack transfer error:', err.response?.data || err.message);
    const code = err.response?.status;
    // Refund only when Paystack clearly refused the request
    if (code >= 400 && code < 500 && code !== 408 && code !== 409) {
      const msg = err.response.data?.message || err.message || 'Transfer failed';
      await failPayout(prisma, payout.id, creatorId, amount, msg);
      return { success: false, error: msg, status: 502 };
    }
    // Timeout, network or server error: the money may have moved
    return {
      success: true,
      payout,
      message: 'Payout is processing while we confirm it with Paystack',
    };
  }

  try {
    if (!transfer.status) {
      await failPayout(prisma, payout.id, creatorId, amount, transfer.message || 'Transfer rejected');
      return {
        success: false,
        error: transfer.message || 'Transfer failed',
        status: 502,
      };
    }

    const transferCode = transfer.data?.transfer_code || transfer.data?.reference || reference;
    const statusFromProvider = (transfer.data?.status || '').toLowerCase();

    if (statusFromProvider === 'success' || statusFromProvider === 'pending' || transfer.status) {
      if (statusFromProvider === 'success') {
        await prisma.$transaction(async (tx) => {
          await tx.creatorPayout.update({
            where: { id: payout.id },
            data: {
              status: 'paid',
              providerReference: transferCode,
              processedAt: new Date(),
            },
          });
          await tx.creatorBalance.update({
            where: { creatorId },
            data: { paidBalance: { increment: amount } },
          });
        });
        return {
          success: true,
          payout: { ...payout, status: 'paid', providerReference: transferCode },
          message: 'Payout sent to your bank account',
        };
      }

      await prisma.creatorPayout.update({
        where: { id: payout.id },
        data: {
          status: 'processing',
          providerReference: transferCode,
        },
      });

      return {
        success: true,
        payout: { ...payout, status: 'processing', providerReference: transferCode },
        message: 'Payout submitted — processing',
      };
    }

    await failPayout(prisma, payout.id, creatorId, amount, 'Unexpected transfer status');
    return { success: false, error: 'Unexpected transfer status', status: 502 };
  } catch (err) {
    // Paystack already answered, so never refund here; leave for the webhook
    console.error('Payout bookkeeping error:', payout.id, err.message);
    return { success: true, payout, message: 'Payout submitted — processing' };
  }
}

async function failPayout(prisma, payoutId, creatorId, amount, reason) {
  await prisma.$transaction(async (tx) => {
    await tx.creatorPayout.update({
      where: { id: payoutId },
      data: {
        status: 'failed',
        failureReason: String(reason).slice(0, 500),
        processedAt: new Date(),
      },
    });
    await tx.creatorBalance.update({
      where: { creatorId },
      data: { availableBalance: { increment: amount } },
    });
  });
}

async function listPayouts(prisma, creatorId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.creatorPayout.findMany({
      where: { creatorId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.creatorPayout.count({ where: { creatorId } }),
  ]);
  return {
    success: true,
    payouts: items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

module.exports = {
  MIN_WITHDRAWAL_KOBO,
  listBanks,
  resolveAccount,
  saveBankAccount,
  getBankAccount,
  requestPayout,
  listPayouts,
  failPayout,
};
