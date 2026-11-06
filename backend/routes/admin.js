const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const { reconcilePaystackVsKre8 } = require('../services/financeReconciliationService');
const prisma = new PrismaClient();

const requireAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    const role = String(user?.role || '').toLowerCase();
    const userType = String(user?.userType || '').toLowerCase();
    const isAdminUser = ['admin', 'super_admin'].includes(role) || ['admin', 'super_admin'].includes(userType);
    if (!isAdminUser) {
      return res.status(403).json({ success: false, message: 'Admin privileges required' });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

router.use(authenticateToken, requireAdmin);

// Drop sales — most recent first regardless of status
router.use(require('./adminDropSales'));
router.use(require('./adminDashboard'));

/**
 * GET /api/admin/finance/reconciliation
 * Live Paystack NGN balance vs KRE8 creator liabilities and ledger totals.
 */
router.get('/finance/reconciliation', async (req, res) => {
  try {
    const report = await reconcilePaystackVsKre8(prisma);
    if (!report.success) {
      return res.status(502).json(report);
    }
    res.json(report);
  } catch (error) {
    console.error('Finance reconciliation error:', error);
    res.status(500).json({ success: false, message: 'Reconciliation failed' });
  }
});

module.exports = router;
