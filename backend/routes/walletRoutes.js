/**
 * Mounted under /api/drops — wallet endpoints (staff-gated by parent router).
 */
const express = require('express');
const router = express.Router();
const {
  listBanks,
  resolveAccount,
  saveBankAccount,
  getBankAccount,
  requestPayout,
  listPayouts,
  MIN_WITHDRAWAL_KOBO,
} = require('../services/walletService');

router.get('/wallet/banks', async (req, res) => {
  try {
    const result = await listBanks();
    if (!result.success) {
      return res.status(502).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('List banks error:', error);
    res.status(500).json({ success: false, message: 'Failed to load banks' });
  }
});

router.post('/wallet/resolve-account', async (req, res) => {
  try {
    const { accountNumber, bankCode } = req.body || {};
    const result = await resolveAccount({ accountNumber, bankCode });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Resolve account error:', error);
    res.status(500).json({ success: false, message: 'Resolve failed' });
  }
});

function bankForClient(bank) {
  if (!bank) return null;
  const { paystackRecipientCode, ...rest } = bank;
  return { ...rest, payoutReady: !!paystackRecipientCode };
}

router.get('/wallet/bank', async (req, res) => {
  try {
    const result = await getBankAccount(req.prisma, req.user.userId);
    res.json({ ...result, bank: bankForClient(result.bank) });
  } catch (error) {
    console.error('Get bank error:', error);
    res.status(500).json({ success: false, message: 'Failed to load bank account' });
  }
});

router.put('/wallet/bank', async (req, res) => {
  try {
    const { bankCode, bankName, accountNumber, accountName } = req.body || {};
    if (!bankCode || !accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'bankCode and accountNumber are required',
      });
    }
    const result = await saveBankAccount(req.prisma, req.user.userId, {
      bankCode,
      bankName,
      accountNumber,
      accountName,
    });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json({ ...result, bank: bankForClient(result.bank) });
  } catch (error) {
    console.error('Save bank error:', error);
    res.status(500).json({ success: false, message: 'Failed to save bank account' });
  }
});

router.post('/wallet/withdraw', async (req, res) => {
  try {
    const amountKobo = req.body?.amountKobo;
    const result = await requestPayout(req.prisma, req.user.userId, { amountKobo });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Withdraw error:', error);
    res.status(500).json({ success: false, message: 'Withdrawal failed' });
  }
});

router.get('/wallet/payouts', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const result = await listPayouts(req.prisma, req.user.userId, { page, limit });
    res.json({ ...result, minWithdrawalKobo: MIN_WITHDRAWAL_KOBO });
  } catch (error) {
    console.error('List payouts error:', error);
    res.status(500).json({ success: false, message: 'Failed to load payouts' });
  }
});

module.exports = router;
