const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configure multer for file uploads with disk storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/avatars');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    // Generate unique filename: userId-timestamp.ext
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${req.user.userId}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// Get all users (for explore page)
router.get('/all', async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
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
        profilePicture: true,
        // portfolioLinks: true, // Temporarily commented out during database setup
        availability: true,
        profileMusicUrl: true,
        profileMusicEnabled: true,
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
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        phoneNumber: true,
        password: true,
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
        portfolioLinks: true,
        profilePicture: true,
        availability: true,
        profileMusicUrl: true,
        profileMusicEnabled: true,
        role: true,
        status: true,
        suspensionReason: true,
        googleId: true,
        agreeToTerms: true,
        profileComplete: true,
        createdAt: true,
        updatedAt: true
      }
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
      portfolioLinks,
      availability,
      profilePicture
    } = req.body;
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    // First get current user data to check completion
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });

    // Determine which fields we're updating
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
      ...(availability !== undefined && { availability }),
      ...(profilePicture !== undefined && { profilePicture })
    };

    // Merge current data with update data to check completion
    const mergedUser = { ...currentUser, ...updateData };

    // Define profile completion criteria
    const isComplete = !!(
      mergedUser.fullName &&
      mergedUser.phoneNumber &&
      mergedUser.primarySkill &&
      mergedUser.secondarySkill &&
      mergedUser.userType // since userType is selected during signup
    );

    // Add profileComplete to update data if it's changing
    if (isComplete !== currentUser.profileComplete) {
      updateData.profileComplete = isComplete;
    }

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: updateData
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

// Upload avatar
router.post('/avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No file uploaded' 
      });
    }

    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
    // Delete old avatar if exists
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { profilePicture: true }
    });

    if (currentUser && currentUser.profilePicture) {
      try {
        // Remove leading / if present and construct filesystem path
        const oldAvatarUrl = currentUser.profilePicture.startsWith('/') 
          ? currentUser.profilePicture.substring(1) 
          : currentUser.profilePicture;
        const oldAvatarPath = path.join(__dirname, '..', oldAvatarUrl);
        await fs.unlink(oldAvatarPath);
      } catch (error) {
        console.log('Old avatar file not found or could not be deleted:', error.message);
      }
    }

    // Update user with new avatar URL (without /api prefix)
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { profilePicture: avatarUrl }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Avatar uploaded successfully',
      user: userWithoutPassword,
      avatarUrl: avatarUrl
    });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to upload avatar' 
    });
  }
});

// Delete avatar
router.delete('/avatar', authenticateToken, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
    // Get current user data
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { profilePicture: true }
    });

    // Delete avatar file if exists
    if (currentUser && currentUser.profilePicture) {
      try {
        // Remove /api prefix from URL to get filesystem path
        const avatarUrl = currentUser.profilePicture.replace('/api', '');
        const avatarPath = path.join(__dirname, '..', avatarUrl);
        await fs.unlink(avatarPath);
      } catch (error) {
        console.log('Avatar file not found or could not be deleted:', error.message);
      }
    }

    // Remove avatar URL from user profile
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { profilePicture: null }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Avatar deleted successfully',
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Avatar deletion error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete avatar' 
    });
  }
});

// Get user profile by username
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const prisma = req.prisma;
    
    // Check if requester is authenticated
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    let isAuthenticated = false;
    let requesterId = null;
    
    if (token) {
      const jwt = require('jsonwebtoken');
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-this-in-production');
        isAuthenticated = true;
        requesterId = decoded.userId;
      } catch {
        isAuthenticated = false;
      }
    }
    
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
        // Only show email/phone if requester is the user themselves or an admin
        email: isAuthenticated ? true : false,
        phoneNumber: isAuthenticated ? true : false,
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
        portfolioLinks: true,
        profilePicture: true,
        availability: true,
        profileMusicUrl: true,
        profileMusicEnabled: true,
        createdAt: true,
        username: true,
        role: true
      }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    // If not the owner or admin, redact email/phone
    if (!isAuthenticated || (requesterId && requesterId !== user.id)) {
      // Check if requester is admin
      let isAdmin = false;
      if (isAuthenticated && requesterId) {
        const requester = await prisma.user.findUnique({
          where: { id: requesterId },
          select: { role: true, userType: true }
        });
        isAdmin = requester && (requester.role === 'admin' || ['admin', 'super_admin'].includes(requester.userType));
      }
      
      if (!isAdmin && requesterId !== user.id) {
        user.email = undefined;
        user.phoneNumber = undefined;
      }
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
