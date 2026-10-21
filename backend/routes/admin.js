const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { exportDatabase } = require('../services/databaseExportService');
const prisma = new PrismaClient();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const { Buffer } = require('buffer');

// Configure multer storage for profile music uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/profile-music');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `music-${req.params.userId}-${uniqueSuffix}${ext}`);
  }
});

// Filter to accept only audio files
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/flac', 'audio/aac'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only audio files are allowed (MP3, WAV, OGG, FLAC, AAC)'), false);
  }
};

const upload = multer({ 
  storage, 
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Helper function to get time ago string
const getTimeAgo = (date) => {
  const now = new Date();
  const diffInSeconds = Math.floor((now - new Date(date)) / 1000);
  
  if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return `${Math.floor(diffInSeconds / 2592000)} months ago`;
};

// Admin middleware - check if user is admin
const requireAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    // Check both 'role' and 'userType' for admin privileges
    const isAdminUser = user && (user.role === 'admin' || ['admin', 'super_admin'].includes(user.userType));
    
    if (!isAdminUser) {
      console.log('🛑 Admin access denied for:', user?.email, '| Role:', user?.role, '| Type:', user?.userType);
      return res.status(403).json({
        success: false,
        message: 'Admin privileges required'
      });
    }
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Apply admin middleware to all routes
router.use(authenticateToken, requireAdmin);

// Dashboard Overview - Get platform stats with time period filter
router.get('/stats', async (req, res) => {
  try {
    const { period = '30d' } = req.query;

    const periodMap = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': null
    };

    const days = periodMap[period];
    const dateFilter = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

    // Build date filter for queries
    const baseUserFilter = dateFilter ? { createdAt: { gte: dateFilter } } : {};
    const baseGigFilter = dateFilter ? { createdAt: { gte: dateFilter } } : {};
    const baseApplicationFilter = dateFilter ? { createdAt: { gte: dateFilter } } : {};
    const completedGigFilter = dateFilter ? { status: 'completed', updatedAt: { gte: dateFilter } } : { status: 'completed' };

    const [
      totalUsers,
      creatives,
      admins,
      superAdmins,
      totalGigs,
      activeGigs,
      completedGigs,
      pendingVerifications,
      flaggedContent,
      newReports,
      applicationsTotal,
      applicationsPending,
      applicationsAccepted,
      applicationsRejected
    ] = await Promise.all([
      prisma.user.count({ where: baseUserFilter }),
      prisma.user.count({ where: { userType: 'creative', ...baseUserFilter } }),
      prisma.user.count({ where: { userType: 'admin', ...baseUserFilter } }),
      prisma.user.count({ where: { userType: 'super_admin', ...baseUserFilter } }),
      prisma.gig.count({ where: baseGigFilter }),
      prisma.gig.count({ where: { status: 'active', ...baseGigFilter } }),
      prisma.gig.count({ where: completedGigFilter }),
      prisma.user.count({ where: { status: 'pending' } }), // Always show current pending verifications
      prisma.gig.count({ where: { status: 'flagged' } }), // Always show current flagged content
      prisma.report.count({ where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }), // Always show recent reports
      prisma.gigApplication.count({ where: baseApplicationFilter }),
      prisma.gigApplication.count({ where: { status: 'pending', ...baseApplicationFilter } }),
      prisma.gigApplication.count({ where: { status: 'accepted', ...baseApplicationFilter } }),
      prisma.gigApplication.count({ where: { status: 'rejected', ...baseApplicationFilter } })
    ]);

    // Calculate growth rates based on the selected period
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [weeklyUsers, monthlyUsers] = await Promise.all([
      prisma.user.count({ where: { createdAt: { gte: oneWeekAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: oneMonthAgo } } })
    ]);

    const weeklyGrowth = weeklyUsers;
    const monthlyGrowth = monthlyUsers;
    const growthRate = totalUsers > 0 ? Math.round((weeklyUsers / totalUsers) * 100) : 0;

    // Calculate revenue data from completed gigs in the period
    const completedGigsWithPrice = await prisma.gig.findMany({
      where: completedGigFilter,
      select: { price: true }
    });

    const totalRevenue = completedGigsWithPrice.reduce((sum, gig) => {
      const price = parseFloat(gig.price) || 0;
      return sum + price;
    }, 0);

    const commission = Math.floor(totalRevenue * 0.1); // 10% platform commission
    const withdrawals = Math.floor(totalRevenue * 0.8); // 80% to creators

    // Get recent activity (always show recent, not filtered by period)
    const [recentUsers, recentGigs, recentCompletedGigs] = await Promise.all([
      prisma.user.findMany({
        take: 3,
        orderBy: { createdAt: 'desc' },
        select: { username: true, createdAt: true }
      }),
      prisma.gig.findMany({
        take: 3,
        orderBy: { createdAt: 'desc' },
        select: { title: true, createdAt: true }
      }),
      prisma.gig.findMany({
        take: 3,
        where: { status: 'completed' },
        orderBy: { updatedAt: 'desc' },
        select: { title: true, updatedAt: true }
      })
    ]);

    const recentActivity = [
      ...recentUsers.map(user => ({
        icon: '👤',
        description: `New user ${user.username} signed up`,
        time: getTimeAgo(user.createdAt),
        date: user.createdAt
      })),
      ...recentGigs.map(gig => ({
        icon: '💼',
        description: `New gig "${gig.title}" posted`,
        time: getTimeAgo(gig.createdAt),
        date: gig.createdAt
      })),
      ...recentCompletedGigs.map(gig => ({
        icon: '✅',
        description: `Gig "${gig.title}" completed`,
        time: getTimeAgo(gig.updatedAt),
        date: gig.updatedAt
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);

    const stats = {
      totalUsers,
      creatives,
      clients: 0, // No longer a separate category
      freelancers: creatives, // Map creatives to freelancers for compatibility
      admins,
      totalGigs,
      postedGigs: totalGigs,
      activeGigs,
      openGigs: activeGigs,
      completedGigs,
      applications: applicationsTotal,
      applicationsPending,
      applicationsAccepted,
      applicationsRejected,
      totalRevenue,
      commission,
      withdrawals,
      growthRate,
      weeklyGrowth,
      monthlyGrowth,
      pendingVerifications,
      flaggedContent,
      newReports,
      recentActivity
    };

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin statistics'
    });
  }
});

// Engagement Over Time - Get daily activity with time period filter
router.get('/engagement-over-time', async (req, res) => {
  try {
    const { period = '30d' } = req.query;

    const periodMap = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': null
    };

    const days = periodMap[period];
    const dateFilter = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

    // Get daily user registrations
    const usersByDay = await prisma.$queryRaw`
      SELECT DATE("createdAt") as date, COUNT(*) as count
      FROM users
      WHERE "createdAt" >= ${dateFilter || new Date('2020-01-01')}
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `;

    // Get daily gig creations
    const gigsByDay = await prisma.$queryRaw`
      SELECT DATE("createdAt") as date, COUNT(*) as count
      FROM gigs
      WHERE "createdAt" >= ${dateFilter || new Date('2020-01-01')}
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `;

    // Get daily applications
    const applicationsByDay = await prisma.$queryRaw`
      SELECT DATE("createdAt") as date, COUNT(*) as count
      FROM gig_applications
      WHERE "createdAt" >= ${dateFilter || new Date('2020-01-01')}
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `;

    // Determine date range for chart
    const daysToShow = days || 30; // Default to 30 days for 'all'
    const engagementData = [];
    const today = new Date();

    for (let i = daysToShow - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

            const key = date.toISOString().split('T')[0];
      const norm = (d) => {
        if (!d) return null;
        if (typeof d === 'string') return d.slice(0, 10);
        if (d instanceof Date) return d.toISOString().slice(0, 10);
        if (typeof d?.toISOString === 'function') return d.toISOString().slice(0, 10);
        return String(d).slice(0, 10);
      };
      const num = (v) => (typeof v === 'bigint' ? Number(v) : Number(v) || 0);
      const userData = usersByDay.find(u => norm(u.date) === key);
      const gigData = gigsByDay.find(g => norm(g.date) === key);
      const appData = applicationsByDay.find(a => norm(a.date) === key);

      engagementData.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        newUsers: num(userData?.count),
        newGigs: num(gigData?.count),
        newApplications: num(appData?.count),
        clicks: 0
      });
    }

    res.json({
      success: true,
      data: engagementData
    });
  } catch (error) {
    console.error('Error fetching engagement data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch engagement data'
    });
  }
});

// Gig Categories - Get gigs by category with time period filter
router.get('/gig-categories', async (req, res) => {
  try {
    const { period = '30d' } = req.query;

    const periodMap = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': null
    };

    const days = periodMap[period];
    const dateFilter = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

    // Get gigs by category with period filter
    const gigsByCategory = dateFilter
      ? await prisma.gig.groupBy({
          by: ['category'],
          _count: {
            id: true
          },
          where: {
            createdAt: {
              gte: dateFilter
            }
          },
          orderBy: {
            _count: {
              id: 'desc'
            }
          },
          take: 6
        })
      : await prisma.gig.groupBy({
          by: ['category'],
          _count: {
            id: true
          },
          orderBy: {
            _count: {
              id: 'desc'
            }
          },
          take: 6
        });

    const categoryData = gigsByCategory.slice(0, 6).map(item => ({
      category: item.category || 'Uncategorized',
      count: item._count.id
    }));

    res.json({
      success: true,
      data: categoryData
    });
  } catch (error) {
    console.error('Error fetching gig categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gig categories'
    });
  }
});

// Gig Engagement - Get top clicked gigs with time period filter
router.get('/gig-engagement', async (req, res) => {
  try {
    const { period = '30d' } = req.query;

    const periodMap = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': null
    };

    const days = periodMap[period];
    const dateFilter = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

    // Get gig click counts with period filter using raw query
    const num = (v) => (typeof v === 'bigint' ? Number(v) : Number(v) || 0);

    // Only gigs that actually have clicks in the period
    const gigsWithClicks = dateFilter
      ? await prisma.$queryRaw`
        SELECT g.id, g.title, g."companyName", COUNT(c.id)::int as click_count
        FROM gigs g
        INNER JOIN gig_clicks c ON g.id = c."gigId" AND c."createdAt" >= ${dateFilter}
        GROUP BY g.id, g.title, g."companyName"
        HAVING COUNT(c.id) > 0
        ORDER BY click_count DESC
        LIMIT 5
      `
      : await prisma.$queryRaw`
        SELECT g.id, g.title, g."companyName", COUNT(c.id)::int as click_count
        FROM gigs g
        INNER JOIN gig_clicks c ON g.id = c."gigId"
        GROUP BY g.id, g.title, g."companyName"
        HAVING COUNT(c.id) > 0
        ORDER BY click_count DESC
        LIMIT 5
      `;

    const engagementData = (gigsWithClicks || [])
      .map((gig) => ({
        id: gig.id,
        title: gig.title || 'Untitled gig',
        companyName: gig.companyName || 'Unknown',
        clickCount: num(gig.click_count)
      }))
      .filter((g) => g.clickCount > 0);

    res.json({
      success: true,
      data: engagementData
    });
  } catch (error) {
    console.error('Error fetching gig engagement:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gig engagement data'
    });
  }
});

// Click Activity - Get daily and hourly click data with time period filter
router.get('/click-activity', async (req, res) => {
  try {
    const { period = '30d' } = req.query;

    const periodMap = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': null
    };

    const days = periodMap[period];
    const dateFilter = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

    // Get daily clicks with period filter
    const clicksByDay = dateFilter
      ? await prisma.$queryRaw`SELECT DATE("createdAt") as date, COUNT(*) as count FROM gig_clicks WHERE "createdAt" >= ${dateFilter} GROUP BY DATE("createdAt") ORDER BY date ASC`
      : await prisma.$queryRaw`SELECT DATE("createdAt") as date, COUNT(*) as count FROM gig_clicks GROUP BY DATE("createdAt") ORDER BY date ASC`;

    // Generate daily data with actual counts
    const daysToShow = days || 30;
    const dailyData = [];
    const today = new Date();

    for (let i = daysToShow - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const dayData = clicksByDay.find(d => d.date.toISOString().split('T')[0] === dateStr);

      dailyData.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        clicks: dayData ? parseInt(dayData.count) : 0
      });
    }

    // Get hourly clicks for today (always today, not affected by period filter)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const clicksByHour = await prisma.$queryRaw`
      SELECT
        EXTRACT(HOUR FROM "createdAt") as hour,
        COUNT(*) as count
      FROM gig_clicks
      WHERE "createdAt" >= ${todayStart}
      GROUP BY EXTRACT(HOUR FROM "createdAt")
      ORDER BY hour ASC
    `;

    // Generate hourly data with actual counts
    const hourlyData = [];
    for (let i = 0; i < 24; i++) {
      const hourData = clicksByHour.find(h => parseInt(h.hour) === i);

      hourlyData.push({
        hour: `${i.toString().padStart(2, '0')}:00`,
        clicks: hourData ? parseInt(hourData.count) : 0
      });
    }

    res.json({
      success: true,
      dailyData,
      hourlyData
    });
  } catch (error) {
    console.error('Error fetching click activity:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch click activity data'
    });
  }
});

// User Management - Get all users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 50, search, role, status } = req.query;
    const skip = (page - 1) * limit;

    let whereClause = {};
    
    if (search) {
      whereClause.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (role && role !== 'all') {
      whereClause.userType = role;
    }

    if (status && status !== 'all') {
      whereClause.status = status;
    }

    const [users, totalCount] = await Promise.all([
        prisma.user.findMany({
          where: whereClause,
          skip: parseInt(skip),
          take: parseInt(limit),
          include: {
            company: true
          },
          orderBy: { createdAt: 'desc' }
        }),
      prisma.user.count({ where: whereClause })
    ]);

    // Remove password from response
    const usersWithoutPasswords = users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    res.json({
      success: true,
      users: usersWithoutPasswords,
      totalCount,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalCount / limit)
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

const ADMIN_USER_TYPES = ['admin', 'super_admin'];
const ALLOWED_ADMIN_USER_TYPES = ['creative', 'admin', 'super_admin'];
const ALLOWED_PLATFORM_ROLES = ['user', 'admin', 'moderator'];

/** Assign account type (userType) and/or platform permission role (role) */
router.patch('/users/:userId/roles', async (req, res) => {
  try {
    const { userId } = req.params;
    const { userType, role } = req.body || {};

    if (userType === undefined && role === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Provide userType and/or role to update'
      });
    }

    if (userType !== undefined && !ALLOWED_ADMIN_USER_TYPES.includes(userType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid userType. Allowed: ${ALLOWED_ADMIN_USER_TYPES.join(', ')}`
      });
    }

    if (role !== undefined && !ALLOWED_PLATFORM_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Allowed: ${ALLOWED_PLATFORM_ROLES.join(', ')}`
      });
    }

    const actorId = req.user.userId || req.user.id;

    const actor = await prisma.user.findUnique({
      where: { id: actorId },
      select: { userType: true, role: true }
    });

    const isSuperAdmin = actor?.userType === 'super_admin';

    const current = await prisma.user.findUnique({
      where: { id: userId },
      select: { userType: true, role: true }
    });

    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const nextUserType =
      userType !== undefined ? userType : current.userType;
    const nextRole =
      role !== undefined ? role : current.role;

    const hadAdminDashboardAccess =
      current.role === 'admin' ||
      (current.userType && ADMIN_USER_TYPES.includes(current.userType));
    const willHaveAdminDashboardAccess =
      nextRole === 'admin' ||
      (nextUserType && ADMIN_USER_TYPES.includes(nextUserType));

    const assignsAdminUserType =
      userType !== undefined &&
      ADMIN_USER_TYPES.includes(userType) &&
      userType !== current.userType;
    const assignsAdminRole =
      role !== undefined && role === 'admin' && role !== current.role;
    const changesAdminUser =
      hadAdminDashboardAccess || willHaveAdminDashboardAccess;

    if (!isSuperAdmin && (assignsAdminUserType || assignsAdminRole || changesAdminUser)) {
      return res.status(403).json({
        success: false,
        message: 'Only the super admin can grant or change admin access.'
      });
    }

    if (userType === 'super_admin' && current.userType !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Super admin role cannot be assigned through the dashboard.'
      });
    }

    if (userId === actorId && hadAdminDashboardAccess && !willHaveAdminDashboardAccess) {
      return res.status(400).json({
        success: false,
        message: 'You cannot remove your own admin access'
      });
    }

    const updateData = {};
    if (userType !== undefined) {
      updateData.userType = userType;
    }
    if (role !== undefined) {
      updateData.role = role;
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        userType: true,
        role: true,
        status: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      message: 'User roles updated successfully',
      user
    });
  } catch (error) {
    console.error('Error updating user roles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user roles',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// User Management - Suspend/Activate user
router.post('/users/:userId/suspend', async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        status: 'suspended',
        suspensionReason: reason
      }
    });

    res.json({
      success: true,
      message: 'User suspended successfully',
      user
    });
  } catch (error) {
    console.error('Error suspending user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to suspend user'
    });
  }
});

// User Management - Activate user
router.post('/users/:userId/activate', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        status: 'active',
        suspensionReason: null
      }
    });

    res.json({
      success: true,
      message: 'User activated successfully',
      user
    });
  } catch (error) {
    console.error('Error activating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to activate user'
    });
  }
});

// User Management - Get user details
router.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        phoneNumber: true,
        userType: true,
        primarySkill: true,
        secondarySkill: true,
        location: true,
        bio: true,
        hourlyRate: true,
        additionalSkills: true,
        instagram: true,
        twitter: true,
        portfolio: true,
        availability: true,
        role: true,
        status: true,
        suspensionReason: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            gigs: true,
            applications: true,
            savedGigs: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user details'
    });
  }
});

// Admin - Upload profile music (admin only)
router.post('/users/:userId/profile-music/upload', upload.single('musicFile'), async (req, res) => {
  try {
    const { userId } = req.params;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No audio file provided'
      });
    }

    // Construct the URL to the uploaded file
    const musicUrl = `/api/uploads/profile-music/${req.file.filename}`;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        profileMusicUrl: musicUrl,
        profileMusicEnabled: true
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        profileMusicUrl: true,
        profileMusicEnabled: true
      }
    });

    res.json({
      success: true,
      message: 'Profile music uploaded successfully',
      user
    });
  } catch (error) {
    console.error('Error uploading profile music:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to upload profile music'
    });
  }
});

// Admin - Update user profile (admin only)
router.put('/users/:userId/profile', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { 
      fullName, 
      phoneNumber, 
      primarySkill, 
      secondarySkill,
      location,
      bio,
      hourlyRate,
      additionalSkills,
      instagram,
      twitter,
      portfolio,
      portfolioLinks,
      availability,
      // Company-specific fields
      companyDescription,
      companyWebsite,
      companyIndustry,
      companySize,
      companyLocation
    } = req.body;

    // First get current user data to check completion
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { company: true }
    });

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Determine which fields we're updating for User model
    const updateData = {
      ...(fullName && { fullName }),
      ...(phoneNumber && { phoneNumber }),
      ...(primarySkill && { primarySkill }),
      ...(secondarySkill && { secondarySkill }),
      ...(location !== undefined && { location }),
      ...(bio !== undefined && { bio }),
      ...(hourlyRate !== undefined && { hourlyRate }),
      ...(additionalSkills !== undefined && { additionalSkills }),
      ...(instagram !== undefined && { instagram }),
      ...(twitter !== undefined && { twitter }),
      ...(portfolio !== undefined && { portfolio }),
      ...(portfolioLinks !== undefined && { portfolioLinks }),
      ...(availability !== undefined && { availability })
    };

    // Handle company-specific updates if user has a company record
    // This handles both legacy 'company' users and creative users with company profiles
    if (currentUser.company || companyDescription || companyWebsite || companyIndustry || companySize || companyLocation) {
      if (currentUser.company) {
        // Update existing company record
        const companyUpdateData = {};
        if (companyDescription !== undefined) companyUpdateData.description = companyDescription;
        if (companyWebsite !== undefined) {
          // Normalize website URL - add https:// if not present
          const normalizedWebsite = companyWebsite.startsWith('http')
            ? companyWebsite
            : `https://${companyWebsite}`;
          companyUpdateData.website = normalizedWebsite;
        }
        if (companyIndustry !== undefined) companyUpdateData.industry = companyIndustry;
        if (companySize !== undefined) companyUpdateData.companySize = companySize;
        if (companyLocation !== undefined) companyUpdateData.location = companyLocation;
        if (fullName) companyUpdateData.companyName = fullName;

        if (Object.keys(companyUpdateData).length > 0) {
          await prisma.company.update({
            where: { userId },
            data: companyUpdateData
          });
        }
      } else if (companyDescription || companyWebsite || companyIndustry || companySize || companyLocation) {
        // Create company record if it doesn't exist and company data is provided
        // Normalize website URL for create as well
        const normalizedWebsite = companyWebsite
          ? (companyWebsite.startsWith('http') ? companyWebsite : `https://${companyWebsite}`)
          : null;

        await prisma.company.create({
          data: {
            userId,
            companyName: fullName || currentUser.fullName,
            description: companyDescription || bio || null,
            website: normalizedWebsite,
            industry: companyIndustry || null,
            companySize: companySize || null,
            location: companyLocation || location || null
          }
        });
      }
    }

    // Merge current data with update data to check completion
    const mergedUser = { ...currentUser, ...updateData };

    // Define profile completion criteria
    const isComplete = !!(
      mergedUser.fullName &&
      mergedUser.phoneNumber &&
      mergedUser.userType // since userType is selected during signup
    );

    // Add profileComplete to update data if it's changing
    if (isComplete !== currentUser.profileComplete) {
      updateData.profileComplete = isComplete;
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: { company: true }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Admin update profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile' 
    });
  }
});

// Admin - Set profile music (admin only)
router.patch('/users/:userId/profile-music', async (req, res) => {
  try {
    const { userId } = req.params;
    const { profileMusicUrl, profileMusicEnabled } = req.body;

    // Validate profileMusicUrl if provided
    if (profileMusicUrl !== undefined) {
      const urlPattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
      if (profileMusicUrl && !urlPattern.test(profileMusicUrl)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid URL format for profile music'
        });
      }
    }

    const updateData = {};
    if (profileMusicUrl !== undefined) {
      updateData.profileMusicUrl = profileMusicUrl;
    }
    if (profileMusicEnabled !== undefined) {
      updateData.profileMusicEnabled = profileMusicEnabled;
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        fullName: true,
        username: true,
        profileMusicUrl: true,
        profileMusicEnabled: true
      }
    });

    res.json({
      success: true,
      message: 'Profile music updated successfully',
      user
    });
  } catch (error) {
    console.error('Error updating profile music:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile music'
    });
  }
});

// User Management - Delete user
router.delete('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Delete user and related data
    await prisma.$transaction(async (tx) => {
      // Delete user's gigs
      await tx.gig.deleteMany({
        where: { createdById: userId }
      });

      // Delete user's applications
      await tx.gigApplication.deleteMany({
        where: { applicantId: userId }
      });

      // Delete user's messages
      await tx.message.deleteMany({
        where: { senderId: userId }
      });

      // Delete user's conversation participants
      await tx.conversationParticipant.deleteMany({
        where: { userId: userId }
      });

      // Delete user's saved gigs
      await tx.savedGig.deleteMany({
        where: { userId: userId }
      });

      // Delete notifications
      await tx.notification.deleteMany({
        where: { userId: userId }
      });

      // Delete reports submitted by user
      await tx.report.deleteMany({
        where: { reporterId: userId }
      });

      // Delete reports against user
      await tx.report.deleteMany({
        where: { reportedUserId: userId }
      });

      // Finally delete the user
      await tx.user.delete({
        where: { id: userId }
      });
    });

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
});

// Gig Management - Get all gigs
router.get('/gigs', async (req, res) => {
  try {
    const { page, limit, status, category, search } = req.query;
    
    let whereClause = {};
    
    if (status && status !== 'all') {
      whereClause.status = status;
    }

    if (category && category !== 'all') {
      whereClause.category = category;
    }

    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { skills: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } }
      ];
    }

    const queryOptions = {
      where: whereClause,
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        },
        _count: {
          select: {
            applications: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    };

    // Only add pagination if page and limit are provided
    if (page && limit) {
      queryOptions.skip = (parseInt(page) - 1) * parseInt(limit);
      queryOptions.take = parseInt(limit);
    }

    const [gigs, totalCount] = await Promise.all([
      prisma.gig.findMany(queryOptions),
      prisma.gig.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      gigs,
      totalCount,
      currentPage: page ? parseInt(page) : 1,
      totalPages: page && limit ? Math.ceil(totalCount / limit) : 1
    });
  } catch (error) {
    console.error('Error fetching gigs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gigs'
    });
  }
});

// Gig Management - Update gig status and other fields
router.patch('/gigs/:gigId', async (req, res) => {
  try {
    const { gigId } = req.params;
    const { 
      status, 
      reason, 
      title, 
      description, 
      category, 
      price, 
      skills, 
      priceRange, 
      location, 
      workArrangement, 
      companyName, 
      modeOfApplication,
      adminNotes
    } = req.body;

    // Build update data object with only provided fields
    const updateData = {};
    if (status !== undefined) updateData.status = status;
    if (reason !== undefined) updateData.adminNotes = reason;
    if (adminNotes !== undefined) updateData.adminNotes = adminNotes;
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (category !== undefined) updateData.category = category;
    if (price !== undefined) updateData.price = price;
    if (skills !== undefined) updateData.skills = skills;
    if (priceRange !== undefined) updateData.priceRange = priceRange;
    if (location !== undefined) updateData.location = location;
    if (workArrangement !== undefined) updateData.workArrangement = workArrangement;
    if (companyName !== undefined) updateData.companyName = companyName;
    if (modeOfApplication !== undefined) updateData.modeOfApplication = modeOfApplication;

    const gig = await prisma.gig.update({
      where: { id: gigId },
      data: updateData,
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Gig updated successfully',
      gig
    });
  } catch (error) {
    console.error('Error updating gig:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update gig'
    });
  }
});

// Gig Management - Delete gig (admin)
router.delete('/gigs/:gigId', async (req, res) => {
  try {
    const { gigId } = req.params;

    await prisma.$transaction(async (tx) => {
      // Remove dependent records first to avoid FK issues
      await tx.gigApplication.deleteMany({ where: { gigId } });
      await tx.savedGig.deleteMany({ where: { gigId } });
      await tx.conversation.deleteMany({ where: { gigId } });
      await tx.gig.delete({ where: { id: gigId } });
    });

    res.json({
      success: true,
      message: 'Gig deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting gig:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete gig'
    });
  }
});

// Application Management - Get all applications
router.get('/applications', async (req, res) => {
  try {
    const { page = 1, limit = 50, status } = req.query;
    const skip = (page - 1) * limit;

    let whereClause = {};
    
    if (status && status !== 'all') {
      whereClause.status = status;
    }

    const [applications, totalCount] = await Promise.all([
      prisma.gigApplication.findMany({
        where: whereClause,
        skip: parseInt(skip),
        take: parseInt(limit),
        include: {
          applicant: {
            select: {
              id: true,
              fullName: true,
              email: true,
              userType: true
            }
          },
          gig: {
            select: {
              id: true,
              title: true,
              price: true,
              budget: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.gigApplication.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      applications,
      totalCount,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalCount / limit)
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch applications'
    });
  }
});

// Reports & Complaints - Get all reports
router.get('/reports', async (req, res) => {
  try {
    const { page = 1, limit = 50, status } = req.query;
    const skip = (page - 1) * limit;

    let whereClause = {};
    
    if (status && status !== 'all') {
      whereClause.status = status;
    }

    const [reports, totalCount] = await Promise.all([
      prisma.report.findMany({
        where: whereClause,
        skip: parseInt(skip),
        take: parseInt(limit),
        include: {
          reporter: {
            select: {
              id: true,
              fullName: true,
              email: true,
              username: true,
              phoneNumber: true,
              location: true,
              bio: true,
              primarySkill: true,
              secondarySkill: true,
              hourlyRate: true,
              additionalSkills: true,
              instagram: true,
              twitter: true,
              portfolio: true,
              portfolioLinks: true,
              availability: true
            }
          },
          reportedUser: {
            select: {
              id: true,
              fullName: true,
              email: true,
              username: true,
              phoneNumber: true,
              location: true,
              bio: true,
              primarySkill: true,
              secondarySkill: true,
              hourlyRate: true,
              additionalSkills: true,
              instagram: true,
              twitter: true,
              portfolio: true,
              portfolioLinks: true,
              availability: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.report.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      reports,
      totalCount,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalCount / limit)
    });
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reports'
    });
  }
});

// Reports & Complaints - Update report status
router.patch('/reports/:reportId', async (req, res) => {
  try {
    const { reportId } = req.params;
    const { status, adminNotes } = req.body;

    const report = await prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        adminNotes,
        reviewedAt: new Date(),
        reviewedBy: req.user.id
      }
    });

    res.json({
      success: true,
      message: 'Report updated successfully',
      report
    });
  } catch (error) {
    console.error('Error updating report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update report'
    });
  }
});

// Database Export - Export database in JSON, SQL, or ZIP format
router.get('/export', async (req, res) => {
  try {
    const { type = 'both' } = req.query;

    // Validate export type
    if (!['json', 'sql', 'both'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid export type. Must be json, sql, or both'
      });
    }

    console.log(`📦 Admin export requested by ${req.user.email} | Type: ${type}`);

    const exportResult = await exportDatabase(type);

    if (exportResult.type === 'zip') {
      // Create ZIP archive and stream it properly
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);

      const archive = archiver('zip', { zlib: { level: 9 } });

      // Handle archive errors
      archive.on('error', (err) => {
        console.error('Archive error:', err);
        if (!res.headersSent) {
          res.status(500).json({
            success: false,
            message: 'Failed to generate ZIP archive'
          });
        }
      });

      // Handle archive warnings
      archive.on('warning', (err) => {
        if (err.code === 'ENOENT') {
          console.warn('Archive warning:', err);
        } else {
          console.error('Archive warning:', err);
        }
      });

      // Pipe archive data to the response
      archive.pipe(res);

      // Add files to the archive
      archive.append(Buffer.from(exportResult.jsonContent, 'utf8'), { name: exportResult.jsonName });
      archive.append(Buffer.from(exportResult.sqlContent, 'utf8'), { name: exportResult.sqlName });

      // Finalize the archive - this is crucial for ZIP integrity
      await archive.finalize();

      // Wait for the archive to finish
      return new Promise((resolve, reject) => {
        archive.on('end', () => {
          console.log(`✅ Archive finalized: ${archive.pointer()} total bytes`);
          resolve();
        });
        archive.on('error', reject);
      });
    } else {
      // Send JSON or SQL as string
      res.setHeader('Content-Type', exportResult.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
      res.send(exportResult.content);
    }
  } catch (error) {
    console.error('Error during database export:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Failed to export database'
      });
    }
  }
});

// Drop Sales - Get all drop sales with filtering and pagination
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
