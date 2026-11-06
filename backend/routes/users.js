const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { sanitizeUser } = require('../utils/userSanitizer');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { randomUUID } = require('crypto');
const { uploadToR2, deleteFromR2, extractKeyFromUrl } = require('../services/storage');

// Configure multer for file uploads with memory storage (for R2 upload)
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

// Configure multer for document uploads (CV, portfolio files)
const documentUpload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for documents
  },
  fileFilter: (req, file, cb) => {
    // Allow PDF, Word documents, and images
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, Word documents, and image files are allowed'), false);
    }
  }
});

function avatarExtension(mimetype, originalname) {
  const fromName = path.extname(originalname || '').toLowerCase();
  if (fromName && fromName.length <= 5) return fromName;
  const map = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp',
  };
  return map[mimetype] || '.jpg';
}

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
        email: false,
        phoneNumber: false,
        userType: true,
        primarySkill: true,
        secondarySkill: true,
        location: true,
        bio: true,
        hourlyRate: true,
        additionalSkills: true,
        instagram: true,
        twitter: true,
        facebook: true,
        linkedin: true,
        tiktok: true,
        portfolio: true,
        profilePicture: true,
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

    console.log('Fetching profile for user ID:', req.user.userId);

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        company: true
      }
    });

    if (!user) {
      console.error('User not found for ID:', req.user.userId);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('User profile fetched successfully:', user.email, 'userType:', user.userType);

    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('Get profile error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      meta: error.meta
    });
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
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
      facebook,
      linkedin,
      tiktok,
      portfolio,
      portfolioLinks,
      availability,
      profilePicture,
      cvUrl,
      portfolioFileUrl,
      userType,
      companyDescription,
      companyWebsite,
      companyIndustry,
      companySize,
      companyLocation
    } = req.body;
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const updateData = {};
    if (fullName !== undefined && fullName !== null && fullName.trim() !== '') {
      updateData.fullName = fullName;
    }
    if (phoneNumber !== undefined && phoneNumber !== null && phoneNumber.trim() !== '') {
      updateData.phoneNumber = phoneNumber;
    }
    if (primarySkill !== undefined && primarySkill !== null && primarySkill.trim() !== '') {
      updateData.primarySkill = primarySkill;
    }
    if (secondarySkill !== undefined && secondarySkill !== null && secondarySkill.trim() !== '') {
      updateData.secondarySkill = secondarySkill;
    }
    if (location !== undefined) {
      updateData.location = location;
    }
    if (bio !== undefined) {
      updateData.bio = bio;
    }
    if (hourlyRate !== undefined) {
      updateData.hourlyRate = hourlyRate;
    }
    if (additionalSkills !== undefined) {
      updateData.additionalSkills = additionalSkills;
    }
    if (instagram !== undefined) {
      let value = instagram;
      if (typeof value === 'string') value = value.replace(/^@+/, '').trim();
      updateData.instagram = value || null;
    }
    if (twitter !== undefined) {
      let value = twitter;
      if (typeof value === 'string') value = value.replace(/^@+/, '').trim();
      updateData.twitter = value || null;
    }
    if (facebook !== undefined) {
      let value = facebook;
      if (typeof value === 'string') value = value.trim();
      updateData.facebook = value || null;
    }
    if (linkedin !== undefined) {
      let value = linkedin;
      if (typeof value === 'string') value = value.trim();
      updateData.linkedin = value || null;
    }
    if (tiktok !== undefined) {
      let value = tiktok;
      if (typeof value === 'string') value = value.replace(/^@+/, '').trim();
      updateData.tiktok = value || null;
    }
    if (portfolio !== undefined) {
      updateData.portfolio = portfolio;
    }
    if (portfolioLinks !== undefined) {
      // JSON.stringify arrays/objects since Prisma field is String not Json
      if (Array.isArray(portfolioLinks) || typeof portfolioLinks === 'object') {
        updateData.portfolioLinks = JSON.stringify(portfolioLinks);
      } else {
        // Keep strings as-is; null stays null
        updateData.portfolioLinks = portfolioLinks;
      }
    }
    if (availability !== undefined) {
      updateData.availability = availability;
    }
    if (profilePicture !== undefined) {
      updateData.profilePicture = profilePicture;
    }
    if (cvUrl !== undefined) {
      updateData.cvUrl = cvUrl;
    }
    if (portfolioFileUrl !== undefined) {
      updateData.portfolioFileUrl = portfolioFileUrl;
    }
    const currentType = String(currentUser.userType || '');
    const staffType = currentType === 'admin' || currentType === 'super_admin';
    if (!staffType && userType === 'creative') {
      updateData.userType = 'creative';
    }

    const mergedUser = { ...currentUser, ...updateData };

    const mergedType = String(mergedUser.userType || '');
    if (mergedType === 'admin' || mergedType === 'super_admin') {
      updateData.profileComplete = !!(mergedUser.fullName && mergedUser.userType);
    } else {
      updateData.profileComplete = !!(mergedUser.fullName && mergedUser.primarySkill);
    }

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: updateData
    });

    // Handle company profile updates (company is now a feature, not a user type)
    // Any user can have a company profile
    if (companyDescription || companyWebsite || companyIndustry || companySize || companyLocation || currentUser.company) {
      try {
        const companyUpdateData = {};
        if (companyDescription !== undefined) companyUpdateData.description = companyDescription;
        if (companyWebsite !== undefined) {
          const normalizedWebsite = companyWebsite.startsWith('http')
            ? companyWebsite
            : `https://${companyWebsite}`;
          companyUpdateData.website = normalizedWebsite;
        }
        if (companyIndustry !== undefined) companyUpdateData.industry = companyIndustry;
        if (companySize !== undefined) companyUpdateData.companySize = companySize;
        if (companyLocation !== undefined) companyUpdateData.location = companyLocation;
        if (fullName) companyUpdateData.companyName = fullName;

        const normalizedWebsite = companyWebsite
          ? (companyWebsite.startsWith('http') ? companyWebsite : `https://${companyWebsite}`)
          : null;

        if (Object.keys(companyUpdateData).length > 0 || companyDescription || companyWebsite) {
          await prisma.company.upsert({
            where: { userId: req.user.userId },
            update: companyUpdateData,
            create: {
              userId: req.user.userId,
              companyName: fullName || currentUser.fullName || 'Company',
              description: companyDescription || bio || null,
              website: normalizedWebsite,
              industry: companyIndustry || null,
              companySize: companySize || null,
              location: companyLocation || location || null
            }
          });
        }
      } catch (companyError) {
        console.error('Company update error (non-fatal):', companyError);
      }
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        company: true
      }
    });

    const { password, ...userWithoutPassword } = updatedUser;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile',
      error: error.message
    });
  }
});

/**
 * Upload profile avatar
 * POST /api/users/avatar  (multipart field: avatar)
 */
router.post('/avatar', authenticateToken, (req, res) => {
  upload.single('avatar')(req, res, async (err) => {
    if (err) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File size must be less than 5MB'
          : err.message || 'Upload failed';
      return res.status(400).json({ success: false, message: msg });
    }

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No image file provided',
        });
      }

      const { PrismaClient } = require('@prisma/client');
      const prisma = req.prisma || new PrismaClient();
      const userId = req.user.userId;

      const current = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, profilePicture: true },
      });

      if (!current) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const ext = avatarExtension(req.file.mimetype, req.file.originalname);
      const key = `avatars/${userId}/${Date.now()}-${randomUUID()}${ext}`;
      const publicUrl = await uploadToR2(req.file.buffer, key, req.file.mimetype);

      // Best-effort cleanup of previous avatar in R2
      if (current.profilePicture) {
        try {
          let oldKey = extractKeyFromUrl(current.profilePicture);
          if (!oldKey && String(current.profilePicture).includes('/avatars/')) {
            oldKey = 'avatars/' + String(current.profilePicture).split('/avatars/')[1];
          }
          if (oldKey && oldKey.startsWith('avatars/')) {
            await deleteFromR2(oldKey);
          }
        } catch (cleanupErr) {
          console.warn('Previous avatar cleanup failed (non-fatal):', cleanupErr.message);
        }
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: { profilePicture: publicUrl },
      });

      const { password, ...safe } = updated;

      return res.json({
        success: true,
        message: 'Avatar uploaded successfully',
        avatarUrl: publicUrl,
        user: sanitizeUser(safe),
      });
    } catch (error) {
      console.error('Avatar upload error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to upload avatar',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  });
});

/**
 * Remove profile avatar
 * DELETE /api/users/avatar
 */
router.delete('/avatar', authenticateToken, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    const userId = req.user.userId;

    const current = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, profilePicture: true },
    });

    if (!current) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (current.profilePicture) {
      try {
        let key = extractKeyFromUrl(current.profilePicture);
        if (!key && String(current.profilePicture).includes('/avatars/')) {
          key = 'avatars/' + String(current.profilePicture).split('/avatars/')[1];
        }
        if (key && (key.startsWith('avatars/') || key.includes('avatars/'))) {
          await deleteFromR2(key.startsWith('avatars/') ? key : 'avatars/' + key);
        }
      } catch (cleanupErr) {
        console.warn('Avatar R2 delete failed (non-fatal):', cleanupErr.message);
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { profilePicture: null },
    });

    const { password, ...safe } = updated;

    return res.json({
      success: true,
      message: 'Avatar removed successfully',
      user: sanitizeUser(safe),
    });
  } catch (error) {
    console.error('Avatar delete error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove avatar',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// Get public profile by username (or id as fallback)
// Used by Profile page for viewing other users — no auth required
// MUST stay after /avatar and /profile routes so those paths are not captured as usernames
router.get('/:username', async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    const identifier = decodeURIComponent(req.params.username || '').trim();

    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: 'Username is required'
      });
    }

    // Public-safe fields only (no email, phone, password, tokens, etc.)
    const publicSelect = {
      id: true,
      fullName: true,
      username: true,
      userType: true,
      primarySkill: true,
      secondarySkill: true,
      location: true,
      bio: true,
      hourlyRate: true,
      additionalSkills: true,
      instagram: true,
      twitter: true,
      facebook: true,
      linkedin: true,
      tiktok: true,
      portfolio: true,
      portfolioLinks: true,
      profilePicture: true,
      availability: true,
      profileMusicUrl: true,
      profileMusicEnabled: true,
      cvUrl: true,
      portfolioFileUrl: true,
      profileComplete: true,
      role: true,
      status: true,
      createdAt: true,
      company: true
    };

    // Prefer username lookup
    let user = await prisma.user.findUnique({
      where: { username: identifier },
      select: publicSelect
    });

    console.log('Username lookup for:', identifier, 'result:', user ? 'Found' : 'Not found');

    // Fallback: look up by id (BrowseCreatives links can use id when username is missing)
    if (!user) {
      // More permissive UUID regex - accepts any UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      console.log('Username lookup failed, trying UUID lookup for:', identifier, 'isUUID:', uuidRegex.test(identifier));
      if (uuidRegex.test(identifier)) {
        user = await prisma.user.findUnique({
          where: { id: identifier },
          select: publicSelect
        });
        console.log('UUID lookup result:', user ? 'Found' : 'Not found');
      } else {
        console.log('Identifier is not a valid UUID:', identifier);
      }
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Hide suspended / inactive accounts from public view
    if (user.status && user.status !== 'active') {
      console.log('User found but status is not active:', user.status, 'for user:', user.username || user.id);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Fetch creator statistics (drops, views, likes)
    let stats = { drops: 0, views: 0, likes: 0 };
    try {
      const userId = user.id;

      // Count published drops (excluding draft, removed, suspended)
      const dropsCount = await prisma.drop.count({
        where: {
          creatorId: userId,
          status: { in: ['live', 'closed', 'scheduled'] }
        }
      });

      // Sum qualified views from DropEngagementStats
      const viewsAgg = await prisma.dropEngagementStats.aggregate({
        where: {
          drop: {
            creatorId: userId
          }
        },
        _sum: {
          qualifiedViews: true
        }
      });

      // Count total likes from DropLike
      const likesCount = await prisma.dropLike.count({
        where: {
          drop: {
            creatorId: userId
          }
        }
      });

      stats = {
        drops: dropsCount,
        views: viewsAgg._sum.qualifiedViews || 0,
        likes: likesCount
      };
    } catch (statsError) {
      console.error('Error fetching profile stats:', statsError);
      // Continue without stats if query fails
    }

    // Do not expose internal status field
    const { status, ...publicUser } = user;

    res.json({
      success: true,
      user: sanitizeUser(publicUser),
      stats: stats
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
