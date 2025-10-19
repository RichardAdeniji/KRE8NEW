const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const prisma = new PrismaClient();

// Admin middleware - check if user is admin
const requireAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || user.role !== 'admin') {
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

// Dashboard Overview - Get platform stats
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      creators,
      entrepreneurs,
      admins,
      totalGigs,
      activeGigs,
      completedGigs,
      pendingVerifications,
      flaggedContent,
      newReports
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { userType: 'professional' } }),
      prisma.user.count({ where: { userType: 'entrepreneur' } }),
      prisma.user.count({ where: { role: 'admin' } }),
      prisma.gig.count(),
      prisma.gig.count({ where: { status: 'active' } }),
      prisma.gig.count({ where: { status: 'completed' } }),
      prisma.user.count({ where: { status: 'pending' } }),
      prisma.gig.count({ where: { status: 'flagged' } }),
      prisma.report.count({ where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } })
    ]);

    // Calculate growth rates (mock data for now)
    const weeklyGrowth = Math.floor(Math.random() * 50) + 10;
    const monthlyGrowth = Math.floor(Math.random() * 200) + 50;
    const growthRate = Math.floor(Math.random() * 25) + 5;

    // Mock revenue data
    const totalRevenue = Math.floor(Math.random() * 10000) + 5000;
    const commission = Math.floor(totalRevenue * 0.1);
    const withdrawals = Math.floor(totalRevenue * 0.8);

    // Recent activity (mock data)
    const recentActivity = [
      {
        icon: '👤',
        description: 'New user John Doe signed up',
        time: '2 minutes ago'
      },
      {
        icon: '💼',
        description: 'New gig "Website Design" posted',
        time: '15 minutes ago'
      },
      {
        icon: '✅',
        description: 'Gig "Logo Design" completed',
        time: '1 hour ago'
      },
      {
        icon: '⚠️',
        description: 'User reported for spam',
        time: '2 hours ago'
      }
    ];

    const stats = {
      totalUsers,
      creators,
      clients: entrepreneurs,
      admins,
      totalGigs,
      postedGigs: totalGigs,
      activeGigs,
      completedGigs,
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
        select: {
          id: true,
          fullName: true,
          email: true,
          username: true,
          userType: true,
          status: true,
          createdAt: true,
          role: true
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      users,
      totalCount,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalCount / limit)
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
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
    const { page = 1, limit = 50, status, category } = req.query;
    const skip = (page - 1) * limit;

    let whereClause = {};
    
    if (status && status !== 'all') {
      whereClause.status = status;
    }

    if (category && category !== 'all') {
      whereClause.category = category;
    }

    const [gigs, totalCount] = await Promise.all([
      prisma.gig.findMany({
        where: whereClause,
        skip: parseInt(skip),
        take: parseInt(limit),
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
      }),
      prisma.gig.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      gigs,
      totalCount,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalCount / limit)
    });
  } catch (error) {
    console.error('Error fetching gigs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gigs'
    });
  }
});

// Gig Management - Update gig status
router.patch('/gigs/:gigId', async (req, res) => {
  try {
    const { gigId } = req.params;
    const { status, reason } = req.body;

    const gig = await prisma.gig.update({
      where: { id: gigId },
      data: {
        status,
        adminNotes: reason
      },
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
              email: true
            }
          },
          reportedUser: {
            select: {
              id: true,
              fullName: true,
              email: true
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

module.exports = router;
