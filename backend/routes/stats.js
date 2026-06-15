const express = require('express');
const router = express.Router();
const { authenticatedLimiter } = require('../server');

// Apply authenticated limiter to all stats routes
router.use(authenticatedLimiter);

// Get total user count
router.get('/users', async (req, res) => {
  try {
    const prisma = req.prisma;
    
    const count = await prisma.user.count();
    
    res.json({
      success: true,
      count: count
    });
  } catch (error) {
    console.error('Get user count error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get user count',
      count: 0
    });
  }
});

// Get platform statistics
router.get('/platform', async (req, res) => {
  try {
    const prisma = req.prisma;
    
    const totalUsers = await prisma.user.count();
    const companies = await prisma.user.count({
      where: { userType: 'company' }
    });
    const professionals = await prisma.user.count({
      where: { userType: 'professional' }
    });
   
    res.json({
      success: true,
      stats: {
        totalUsers,
        companies,
        professionals,
       activeCreators: totalUsers // For now, all users are considered active
     }
   });
  } catch (error) {
    console.error('Get platform stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get platform stats'
    });
  }
});

// Get user statistics by ID
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const prisma = req.prisma;
    
    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        createdAt: true
      }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get gig counts
    const [totalGigs, activeGigs, completedGigs] = await Promise.all([
      prisma.gig.count({
        where: { createdById: userId }
      }),
      prisma.gig.count({
        where: { 
          createdById: userId,
          status: 'active'
        }
      }),
      prisma.gig.count({
        where: { 
          createdById: userId,
          status: 'completed'
        }
      })
    ]);
    
    // Calculate member duration
    const memberSince = new Date(user.createdAt);
    const now = new Date();
    const daysSinceMember = Math.floor((now - memberSince) / (1000 * 60 * 60 * 24));
    
    res.json({
      success: true,
      stats: {
        totalGigs,
        activeGigs,
        completedGigs,
        memberSince: user.createdAt,
        daysSinceMember,
        rating: 'New' // Placeholder until rating system is implemented
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get user stats'
    });
  }
});

module.exports = router;
