const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Get all users (for explore page)
router.get('/all', async (req, res) => {
  try {
    const prisma = req.prisma;
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        username: true,
        email: false, // Don't expose emails publicly
        phoneNumber: false, // Don't expose phone numbers publicly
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
        // portfolioLinks: true, // Temporarily commented out during database setup
        availability: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      success: true,
      users: users
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get users',
      users: []
    });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const prisma = req.prisma;
    
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get user profile' 
    });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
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
      // portfolioLinks, // Temporarily commented out during database setup
      availability
    } = req.body;
    const prisma = req.prisma;

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: {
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
        // ...(portfolioLinks !== undefined && { portfolioLinks }), // Temporarily commented out during database setup
        ...(availability !== undefined && { availability })
      }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile' 
    });
  }
});

// Get user profile by username
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const prisma = req.prisma;
    
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username },
          { id: username } // Also allow lookup by ID
        ]
      },
      select: {
        id: true,
        fullName: true,
        email: false, // Don't expose emails publicly
        phoneNumber: false, // Don't expose phone numbers publicly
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
        createdAt: true,
        username: true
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
      user: user
    });
  } catch (error) {
    console.error('Get user by username error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get user profile' 
    });
  }
});

module.exports = router;
