const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const { reconcilePaystackVsKre8 } = require('../services/financeReconciliationService');
const prisma = new PrismaClient();

const requireAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    const isAdminUser = user && (user.role === 'admin' || ['admin', 'super_admin'].includes(user.userType));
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

router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    const creatives = await prisma.user.count({ where: { userType: 'creative' } });
    res.json({
      success: true,
      stats: {
        totalUsers,
        creatives,
        clients: 0,
        freelancers: creatives,
        admins: 0,
        totalGigs: 0,
        postedGigs: 0,
        activeGigs: 0,
        openGigs: 0,
        completedGigs: 0,
        applications: 0,
        applicationsPending: 0,
        applicationsAccepted: 0,
        applicationsRejected: 0,
        totalRevenue: 0,
        commission: 0,
        withdrawals: 0,
        growthRate: 0,
        weeklyGrowth: 0,
        monthlyGrowth: 0,
        pendingVerifications: 0,
        flaggedContent: 0,
        newReports: 0,
        recentActivity: [],
      },
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch admin statistics' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 50);
    const skip = (page - 1) * limit;
    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, fullName: true, email: true, username: true, userType: true,
          status: true, createdAt: true, profilePicture: true,
        },
      }),
      prisma.user.count(),
    ]);
    res.json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ success: false, message: 'Failed to load users' });
  }
});

module.exports = router;
