const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { parsePeriod } = require('../utils/metricsPeriod');

const router = express.Router();
const fallbackPrisma = new PrismaClient();

const ACCOUNT_TYPES = ['creative', 'admin', 'super_admin'];
const PLATFORM_ROLES = ['user', 'admin', 'moderator'];

/** Drop lifecycle events that count as "published" on the Drops feed. */
const DROP_PUBLISH_EVENTS = ['published', 'auto_published'];

function db(req) {
  return req.prisma || fallbackPrisma;
}

function actor(req) {
  return {
    id: req.user?.userId || req.user?.id,
    role: String(req.user?.role || '').toLowerCase(),
    userType: String(req.user?.userType || '').toLowerCase(),
  };
}

function isSuperAdmin(req) {
  const a = actor(req);
  return a.userType === 'super_admin' || a.role === 'super_admin';
}

function windowStart(period) {
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function dayKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function eachDay(start, end) {
  const days = [];
  const cursor = new Date(Date.UTC(
    start.getUTCFullYear(),
    start.getUTCMonth(),
    start.getUTCDate()
  ));
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  while (cursor <= last) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

router.get('/stats', async (req, res) => {
  try {
    const prisma = db(req);
    const { since } = parsePeriod(req.query.period);
    const userWindow = since ? { createdAt: { gte: since } } : {};
    const publishWindow = {
      eventType: { in: DROP_PUBLISH_EVENTS },
      ...(since ? { createdAt: { gte: since } } : {}),
    };
    const paidWindow = {
      paymentStatus: 'success',
      ...(since ? { paidAt: { gte: since } } : {}),
    };
    const viewWindow = {
      eventType: 'qualified_view',
      ...(since ? { createdAt: { gte: since } } : {}),
    };

    const [
      totalUsers,
      creatives,
      admins,
      newUsers,
      newCreators,
      liveDrops,
      dropsPublished,
      paidUnlocks,
      qualifiedViews,
      newReports,
      revenue,
      pendingPayouts,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { userType: 'creative' } }),
      prisma.user.count({ where: { userType: { in: ['admin', 'super_admin'] } } }),
      prisma.user.count({ where: userWindow }),
      prisma.user.count({ where: { userType: 'creative', ...userWindow } }),
      prisma.drop.count({ where: { status: 'live' } }),
      prisma.dropEvent.count({ where: publishWindow }),
      prisma.dropPurchase.count({ where: paidWindow }),
      prisma.dropInteraction.count({ where: viewWindow }),
      prisma.report.count({ where: { status: 'pending' } }),
      prisma.dropTransaction.aggregate({
        where: { purchase: paidWindow },
        _sum: { grossAmount: true, commissionAmount: true, creatorNet: true, processingFee: true },
        _count: true,
      }),
      prisma.creatorPayout.aggregate({
        where: { status: { in: ['pending', 'processing'] } },
        _sum: { amount: true },
      }),
    ]);

    const grossKobo = revenue._sum.grossAmount || 0;
    const commissionKobo = revenue._sum.commissionAmount || 0;

    res.json({
      success: true,
      stats: {
        // Growth
        totalUsers,
        creatives,
        admins,
        newUsers,
        newCreators,
        // Drops funnel
        liveDrops,
        dropsPublished,
        paidUnlocks,
        qualifiedViews,
        salesCount: revenue._count || 0,
        // Money (kobo)
        grossRevenueKobo: grossKobo,
        commissionKobo,
        creatorNetKobo: revenue._sum.creatorNet || 0,
        processingFeeKobo: revenue._sum.processingFee || 0,
        pendingPayoutsKobo: pendingPayouts._sum.amount || 0,
        // Moderation
        newReports,
        flaggedContent: newReports,
      },
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch admin statistics' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const prisma = db(req);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 50);
    const skip = (page - 1) * limit;
    const search = String(req.query.search || '').trim();
    const userType = String(req.query.userType || req.query.role || '').trim();
    const status = String(req.query.status || '').trim();

    const where = {};
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (userType && userType !== 'all' && ACCOUNT_TYPES.includes(userType)) {
      where.userType = userType;
    }
    if (status && status !== 'all') where.status = status;

    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          username: true,
          userType: true,
          role: true,
          status: true,
          createdAt: true,
          profilePicture: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    const totalPages = Math.ceil(totalCount / limit) || 1;
    res.json({
      success: true,
      users,
      totalCount,
      totalPages,
      pagination: { page, limit, totalCount, totalPages },
    });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ success: false, message: 'Failed to load users' });
  }
});

router.patch('/users/:id/roles', async (req, res) => {
  try {
    const prisma = db(req);
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) return res.status(404).json({ success: false, message: 'User not found' });

    const targetIsStaff = ['admin', 'super_admin'].includes(String(target.userType || ''));
    if (!isSuperAdmin(req) && targetIsStaff) {
      return res.status(403).json({ success: false, message: 'Only a super admin can change staff accounts' });
    }

    const data = {};
    if (req.body.userType !== undefined) {
      const nextType = String(req.body.userType);
      if (!ACCOUNT_TYPES.includes(nextType)) {
        return res.status(400).json({ success: false, message: 'That account type is not available' });
      }
      if (!isSuperAdmin(req) && nextType !== 'creative') {
        return res.status(403).json({ success: false, message: 'Only a super admin can assign staff' });
      }
      data.userType = nextType;
    }
    if (req.body.role !== undefined) {
      const nextRole = String(req.body.role);
      if (!PLATFORM_ROLES.includes(nextRole)) {
        return res.status(400).json({ success: false, message: 'That role is not available' });
      }
      if (!isSuperAdmin(req) && nextRole === 'admin') {
        return res.status(403).json({ success: false, message: 'Only a super admin can assign the admin role' });
      }
      data.role = nextRole;
    }
    if (!Object.keys(data).length) {
      return res.status(400).json({ success: false, message: 'Nothing to update' });
    }

    const user = await prisma.user.update({
      where: { id: target.id },
      data,
      select: { id: true, fullName: true, email: true, userType: true, role: true, status: true },
    });
    res.json({ success: true, message: 'Roles updated', user });
  } catch (error) {
    console.error('Admin role update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update roles' });
  }
});

router.post('/users/:id/suspend', async (req, res) => {
  try {
    const prisma = db(req);
    const me = actor(req);
    if (req.params.id === me.id) {
      return res.status(400).json({ success: false, message: 'You cannot suspend your own account' });
    }
    const reason = String(req.body?.reason || '').slice(0, 500);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { status: 'suspended', suspensionReason: reason || null },
      select: { id: true, status: true },
    });
    res.json({ success: true, message: 'User suspended', user });
  } catch (error) {
    console.error('Suspend user error:', error);
    res.status(500).json({ success: false, message: 'Failed to suspend user' });
  }
});

router.post('/users/:id/activate', async (req, res) => {
  try {
    const prisma = db(req);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { status: 'active', suspensionReason: null },
      select: { id: true, status: true },
    });
    res.json({ success: true, message: 'User activated', user });
  } catch (error) {
    console.error('Activate user error:', error);
    res.status(500).json({ success: false, message: 'Failed to activate user' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const prisma = db(req);
    const me = actor(req);
    if (req.params.id === me.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }
    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    const blocked = error.code === 'P2003' || error.code === 'P2014';
    res.status(blocked ? 409 : 500).json({
      success: false,
      message: blocked
        ? 'This user still has purchases or payouts, so the account cannot be deleted.'
        : 'Failed to delete user',
    });
  }
});

router.put('/users/:id/profile', async (req, res) => {
  try {
    const prisma = db(req);
    const allowed = ['fullName', 'phoneNumber', 'bio', 'location', 'primarySkill', 'secondarySkill', 'username'];
    const data = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: { id: true, fullName: true, email: true, username: true, userType: true, role: true, status: true },
    });
    res.json({ success: true, message: 'Profile updated', user });
  } catch (error) {
    console.error('Admin profile update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

router.get('/gigs', async (req, res) => {
  try {
    const prisma = db(req);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 50);
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const where = {};
    if (status && status !== 'all') where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
      ];
    }
    const [gigs, totalCount] = await Promise.all([
      prisma.gig.findMany({
        where,
        skip: search ? 0 : (page - 1) * limit,
        take: search ? 100 : limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.gig.count({ where }),
    ]);
    res.json({
      success: true,
      gigs,
      totalCount,
      totalPages: Math.ceil(totalCount / limit) || 1,
    });
  } catch (error) {
    console.error('Admin gigs error:', error);
    res.status(500).json({ success: false, message: 'Failed to load gigs' });
  }
});

router.patch('/gigs/:id', async (req, res) => {
  try {
    const prisma = db(req);
    const allowed = [
      'title', 'description', 'category', 'price', 'skills', 'priceRange',
      'location', 'workArrangement', 'companyName', 'modeOfApplication', 'adminNotes', 'status',
    ];
    const data = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }
    if (data.price !== undefined) data.price = Number(data.price);
    const gig = await prisma.gig.update({ where: { id: req.params.id }, data });
    res.json({ success: true, message: 'Gig updated', gig });
  } catch (error) {
    console.error('Admin gig update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update gig' });
  }
});

router.delete('/gigs/:id', async (req, res) => {
  try {
    const prisma = db(req);
    await prisma.gig.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Gig deleted' });
  } catch (error) {
    console.error('Admin gig delete error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete gig' });
  }
});

router.get('/applications', async (req, res) => {
  try {
    const prisma = db(req);
    const applications = await prisma.gigApplication.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: {
        gig: { select: { id: true, title: true } },
        applicant: { select: { id: true, fullName: true, email: true } },
      },
    });
    res.json({ success: true, applications });
  } catch (error) {
    console.error('Admin applications error:', error);
    res.status(500).json({ success: false, message: 'Failed to load applications' });
  }
});

router.get('/reports', async (req, res) => {
  try {
    const prisma = db(req);
    const reports = await prisma.report.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: { select: { id: true, fullName: true, email: true } },
        reportedUser: { select: { id: true, fullName: true, email: true } },
      },
    });
    res.json({ success: true, reports });
  } catch (error) {
    console.error('Admin reports error:', error);
    res.status(500).json({ success: false, message: 'Failed to load reports' });
  }
});

router.get('/engagement-over-time', async (req, res) => {
  try {
    const prisma = db(req);
    const { since } = parsePeriod(req.query.period);
    // "All time" would produce an enormous series, so cap the chart at 90 days.
    const start = since || new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const end = new Date();
    const [users, publishes, purchases, views] = await Promise.all([
      prisma.user.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
      prisma.dropEvent.findMany({
        where: { eventType: { in: DROP_PUBLISH_EVENTS }, createdAt: { gte: start } },
        select: { createdAt: true },
      }),
      prisma.dropPurchase.findMany({
        where: { paymentStatus: 'success', paidAt: { gte: start } },
        select: { paidAt: true },
      }),
      prisma.dropInteraction.findMany({
        where: { eventType: 'qualified_view', createdAt: { gte: start } },
        select: { createdAt: true },
      }),
    ]);
    const buckets = new Map(eachDay(start, end).map((day) => [day, {
      date: day, newUsers: 0, dropsPublished: 0, paidUnlocks: 0, qualifiedViews: 0,
    }]));
    const add = (rows, field, dateOf = (row) => row.createdAt) => {
      for (const row of rows) {
        const bucket = buckets.get(dayKey(dateOf(row)));
        if (bucket) bucket[field] += 1;
      }
    };
    add(users, 'newUsers');
    add(publishes, 'dropsPublished');
    add(purchases, 'paidUnlocks', (row) => row.paidAt);
    add(views, 'qualifiedViews');
    res.json({ success: true, data: Array.from(buckets.values()) });
  } catch (error) {
    console.error('Engagement chart error:', error);
    res.status(500).json({ success: false, message: 'Failed to load engagement' });
  }
});

router.get('/gig-categories', async (req, res) => {
  try {
    const prisma = db(req);
    const start = windowStart(req.query.period);
    const rows = await prisma.gig.groupBy({
      by: ['category'],
      where: { createdAt: { gte: start } },
      _count: { _all: true },
    });
    rows.sort((a, b) => b._count._all - a._count._all);
    res.json({
      success: true,
      data: rows.slice(0, 12).map((row) => ({ category: row.category || 'Other', count: row._count._all })),
    });
  } catch (error) {
    console.error('Gig categories error:', error);
    res.status(500).json({ success: false, message: 'Failed to load categories' });
  }
});

router.get('/gig-engagement', async (req, res) => {
  try {
    const prisma = db(req);
    const start = windowStart(req.query.period);
    const grouped = await prisma.gigClick.groupBy({
      by: ['gigId'],
      where: { createdAt: { gte: start } },
      _count: { _all: true },
    });
    grouped.sort((a, b) => b._count._all - a._count._all);
    grouped.splice(5);
    const gigs = await prisma.gig.findMany({
      where: { id: { in: grouped.map((row) => row.gigId) } },
      select: { id: true, title: true },
    });
    const titles = new Map(gigs.map((gig) => [gig.id, gig.title]));
    res.json({
      success: true,
      data: grouped.map((row) => ({
        id: row.gigId,
        title: titles.get(row.gigId) || 'Gig',
        clickCount: row._count._all,
      })),
    });
  } catch (error) {
    console.error('Gig engagement error:', error);
    res.status(500).json({ success: false, message: 'Failed to load gig engagement' });
  }
});

router.get('/click-activity', async (req, res) => {
  try {
    const prisma = db(req);
    const start = windowStart(req.query.period);
    const clicks = await prisma.gigClick.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true },
    });
    const daily = new Map(eachDay(start, new Date()).map((day) => [day, { date: day, clicks: 0 }]));
    const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour: `${hour}:00`, clicks: 0 }));
    for (const click of clicks) {
      const at = new Date(click.createdAt);
      const day = daily.get(dayKey(at));
      if (day) day.clicks += 1;
      hourly[at.getUTCHours()].clicks += 1;
    }
    res.json({
      success: true,
      dailyData: Array.from(daily.values()),
      hourlyData: hourly,
    });
  } catch (error) {
    console.error('Click activity error:', error);
    res.status(500).json({ success: false, message: 'Failed to load click activity' });
  }
});

module.exports = router;
