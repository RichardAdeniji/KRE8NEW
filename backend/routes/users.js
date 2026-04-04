const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.memoryStorage();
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
        // portfolioLinks: true, // Temporarily commented out during database setup
        availability: true,
        createdAt: true,
        profilePicture: true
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
      portfolioLinks,
      availability,
      profilePicture
    } = req.body;
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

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
        ...(portfolioLinks !== undefined && { portfolioLinks }),
        ...(availability !== undefined && { availability }),
        ...(profilePicture !== undefined && { profilePicture })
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

// Upload avatar
router.post('/avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const prisma = req.prisma;
    
    // Enhanced validation
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'Only JPEG, PNG, GIF, and WebP images are allowed'
      });
    }

    // Check file dimensions (optional - would need image processing library)
    // For now, we'll just validate size and format
    
    // For now, we'll store the image as base64
    // In production, you should use cloud storage (AWS S3, Cloudinary, etc.)
    const base64Image = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    // Optimize: If image is too large, we could compress it here
    // For now, we'll just store it as-is with size validation already done by multer

    // Update user's profile picture
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { profilePicture: dataUrl }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Avatar uploaded successfully',
      user: userWithoutPassword,
      metadata: {
        size: req.file.size,
        mimetype: req.file.mimetype,
        originalName: req.file.originalname
      }
    });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload avatar'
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
        email: true, // Show email publicly
        phoneNumber: true, // Show phone number publicly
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
        availability: true,
        createdAt: true,
        username: true,
        profilePicture: true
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
