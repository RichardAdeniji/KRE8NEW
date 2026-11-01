/**
 * KRE8 Drops — Creator wallet (bank + Paystack Transfer payouts)
 *
 * Purchase flow already credits CreatorBalance (see entitlementService).
 * This module: saved bank account, name enquiry, withdraw to NGN account.
 */

const axios = require('axios');
const { randomUUID } = require('crypto');
const { getOrCreateBalance } = require('./creatorEarningsService');

const PAYSTACK_BASE = 'https://api.paystack.co';

/** Minimum withdrawal in kobo (₦100). Override with DROPS_MIN_WITHDRAWAL_KOBO. */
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

/**
 * List Nigerian banks from Paystack (cached lightly by caller if needed).
 */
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

/**
 * Resolve account name (Paystack resolve account number).
 */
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

/**
 * Save / update creator bank account + create Paystack transfer recipient.
 */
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
 * Request withdrawal of available balance to saved bank account.
 */
async function requestPayout(prisma, creatorId, { amountKobo } = {}) {
  const balance = await getOrCreateBalance(prisma, creatorId);
  const bank = await prisma.creatorBankAccount.findUnique({ where: { creatorId } });

  if (!bank || !bank.paystackRecipientCode) {
    return {
      success: false,
      error: 'Add and verify a Nigerian bank account before withdrawing',
      status: 400,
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
      error: `Minimum withdrawal is ₦${(MIN_WITHDRAWAL_KOBO / 100).toLocaleString()}`,
      status: 400,
    };
  }
  if (amount > balance.availableBalance) {
    return {
      success: false,
      error: 'Amount exceeds available balance',
      status: 400,
    };
  }

  // Only one open payout at a time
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
    };
  }

  const reference = `kre8_po_${creatorId.slice(0, 8)}_${randomUUID().slice(0, 10)}`;

  // Lock funds: available → reserved via payout row + decrement available
  const payout = await prisma.$transaction(async (tx) => {
    const bal = await tx.creatorBalance.findUnique({ where: { creatorId } });
    if (!bal || bal.availableBalance < amount) {
      throw new Error('INSUFFICIENT');
    }

    await tx.creatorBalance.update({
      where: { creatorId },
      data: { availableBalance: { decrement: amount } },
    });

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

  // Call Paystack Transfer
  try {
    const transfer = await paystack('POST', '/transfer', {
      source: 'balance',
      amount,
      reference,
      recipient: bank.paystackRecipientCode,
      reason: 'KRE8 Drops creator payout',
    });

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

    // Paystack may return success | pending | otp etc.
    if (statusFromProvider === 'success' || statusFromProvider === 'pending' || transfer.status) {
      // Keep processing until webhook/confirm; for success mark paid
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
    console.error('Paystack transfer error:', err.response?.data || err.message);
    const msg = err.response?.data?.message || err.message || 'Transfer failed';
    await failPayout(prisma, payout.id, creatorId, amount, msg);
    return { success: false, error: msg, status: 502 };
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
    // Return funds to available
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
