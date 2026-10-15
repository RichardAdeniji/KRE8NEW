const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const prisma = new PrismaClient();

const requireAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    const isAdminUser =
      user &&
      (user.role === 'admin' ||
        user.role === 'moderator' ||
        ['admin', 'super_admin'].includes(user.userType));
    if (!isAdminUser) {
      return res.status(403).json({ success: false, message: 'Admin privileges required' });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

router.use(authenticateToken, requireAdmin);

// Optional split modules (no-op stubs or full handlers)
try {
  require('./adminHandlers1')(router, prisma, null, null);
} catch (e) {
  console.warn('adminHandlers1 not loaded:', e.message);
}
try {
  require('./adminHandlers2')(router, prisma, null, null);
} catch (e) {
  console.warn('adminHandlers2 not loaded:', e.message);
}
try {
  require('./adminHandlers3')(router, prisma, null, null);
} catch (e) {
  console.warn('adminHandlers3 not loaded:', e.message);
}

// Always register Drop sales here so the tab works even if handlers3 fails
router.get('/drops-sales', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;
    const { search, status, period = '30d' } = req.query;

    const periodMap = { '7d': 7, '30d': 30, '90d': 90, 'all': null };
    const days = periodMap[period] !== undefined ? periodMap[period] : 30;
    const dateFilter = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

    const where = {};
    if (status && status !== 'all') where.paymentStatus = status;
    else where.paymentStatus = { in: ['success', 'refunded', 'pending', 'failed'] };
    if (dateFilter) where.createdAt = { gte: dateFilter };
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { drop: { title: { contains: q, mode: 'insensitive' } } },
        { buyer: { fullName: { contains: q, mode: 'insensitive' } } },
        { buyer: { email: { contains: q, mode: 'insensitive' } } },
        { buyer: { username: { contains: q, mode: 'insensitive' } } },
        { providerReference: { contains: q, mode: 'insensitive' } },
      ];
    }

    const successWhere = {
      paymentStatus: 'success',
      ...(dateFilter ? { paidAt: { gte: dateFilter } } : {}),
    };

    const [sales, totalCount, agg, refundedCount] = await Promise.all([
      prisma.dropPurchase.findMany({
        where,
        include: {
          drop: {
            select: {
              id: true,
              title: true,
              slug: true,
              coverImage: true,
              category: true,
              creator: {
                select: { id: true, fullName: true, username: true, email: true },
              },
            },
          },
          buyer: {
            select: {
              id: true,
              fullName: true,
              username: true,
              email: true,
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
          entitlement: { select: { status: true, grantedAt: true } },
        },
        orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.dropPurchase.count({ where }),
      prisma.dropTransaction.aggregate({
        where: { purchase: successWhere },
        _sum: {
          grossAmount: true,
          commissionAmount: true,
          creatorNet: true,
          processingFee: true,
        },
        _count: true,
      }),
      prisma.dropPurchase.count({
        where: {
          paymentStatus: 'refunded',
          ...(dateFilter ? { updatedAt: { gte: dateFilter } } : {}),
        },
      }),
    ]);

    res.json({
      success: true,
      sales,
      summary: {
        salesCount: agg._count || 0,
        grossAmount: agg._sum.grossAmount || 0,
        commissionAmount: agg._sum.commissionAmount || 0,
        creatorNet: agg._sum.creatorNet || 0,
        processingFee: agg._sum.processingFee || 0,
        refundedCount,
        currency: 'NGN',
      },
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Admin drops-sales error:', error);
    if (error.code === 'P2021' || (error.message && String(error.message).includes('does not exist'))) {
      return res.json({
        success: true,
        sales: [],
        summary: {
          salesCount: 0,
          grossAmount: 0,
          commissionAmount: 0,
          creatorNet: 0,
          processingFee: 0,
          refundedCount: 0,
          currency: 'NGN',
        },
        pagination: { page: 1, limit: 50, totalCount: 0, totalPages: 1 },
      });
    }
    res.status(500).json({ success: false, message: 'Failed to load Drop sales' });
  }
});

module.exports = router;
