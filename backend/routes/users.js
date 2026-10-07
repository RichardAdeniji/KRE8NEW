const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { sanitizeUser } = require('../utils/userSanitizer');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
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
        facebook: true,
        linkedin: true,
        tiktok: true,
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

    // Remove password from response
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
      // Company-specific fields
      companyDescription,
      companyWebsite,
      companyIndustry,
      companySize,
      companyLocation
    } = req.body;
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    // First get current user data to check completion
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });

    // Null check for currentUser
    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Determine which fields we're updating with safer field spreading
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
    if (userType !== undefined) {
      updateData.userType = userType;
    }

    // Merge current data with update data to check completion
    const mergedUser = { ...currentUser, ...updateData };

    // Define profile completion criteria based on user type
    let isComplete = false;
    
    if (mergedUser.userType === 'freelancer') {
      isComplete = !!(
        mergedUser.fullName &&
        mergedUser.primarySkill // freelancer needs primary skill
      );
    } else if (mergedUser.userType === 'company') {
      isComplete = !!(
        mergedUser.fullName &&
        mergedUser.companyName || mergedUser.fullName // company needs name
      );
    } else {
      // Fallback for users without type set
      isComplete = !!(
        mergedUser.fullName &&
        mergedUser.userType
      );
    }

    // Only set profileComplete if it's explicitly requested in the request
    if (req.body.profileComplete !== undefined) {
      updateData.profileComplete = req.body.profileComplete;
    }

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: updateData
    });

    // Handle company creation/update when userType is set to company
    if (userType === 'company' || currentUser.userType === 'company') {
      try {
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

        // Normalize website URL for create as well
        const normalizedWebsite = companyWebsite 
          ? (companyWebsite.startsWith('http') ? companyWebsite : `https://${companyWebsite}`)
          : null;

        // Only create/update company if we have some company data or if userType was just set to company
        if (Object.keys(companyUpdateData).length > 0 || userType === 'company') {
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
        // Log company error but don't crash the whole request
        console.error('Company update error (non-fatal):', companyError);
        // Continue to return the updated user even if company update failed
      }
    }

    // Fetch updated user with company relation
    const updatedUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        company: true
      }
    });

    // Remove password from response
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
    
    // Delete old avatar from R2 if exists
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { profilePicture: true }
    });

    if (currentUser && currentUser.profilePicture) {
      try {
        const oldKey = extractKeyFromUrl(currentUser.profilePicture);
        if (oldKey) {
          await deleteFromR2(oldKey);
          console.log('Old avatar deleted from R2:', oldKey);
        }
      } catch (error) {
        console.log('Old avatar file not found or could not be deleted:', error.message);
      }
    }

    // Generate unique filename for R2
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(req.file.originalname);
    const key = `avatars/avatar-${req.user.userId}-${uniqueSuffix}${ext}`;
    
    // Upload to R2
    const avatarUrl = await uploadToR2(req.file.buffer, key, req.file.mimetype);
    
    // Update user with new avatar URL
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { profilePicture: avatarUrl }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Avatar uploaded successfully',
      user: sanitizeUser(userWithoutPassword),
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

// Upload CV file
router.post('/cv', authenticateToken, documentUpload.single('cv'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No file uploaded' 
      });
    }

    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
    // Delete old CV from R2 if exists
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { cvUrl: true }
    });

    if (currentUser && currentUser.cvUrl) {
      try {
        const oldKey = extractKeyFromUrl(currentUser.cvUrl);
        if (oldKey) {
          await deleteFromR2(oldKey);
          console.log('Old CV deleted from R2:', oldKey);
        }
      } catch (error) {
        console.log('Old CV file not found or could not be deleted:', error.message);
      }
    }

    // Generate unique filename for R2
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(req.file.originalname);
    const key = `cv-files/cv-${req.user.userId}-${uniqueSuffix}${ext}`;
    
    // Upload to R2
    const cvUrl = await uploadToR2(req.file.buffer, key, req.file.mimetype);
    
    // Update user with new CV URL
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { cvUrl: cvUrl }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'CV uploaded successfully',
      user: sanitizeUser(userWithoutPassword),
      cvUrl: cvUrl
    });
  } catch (error) {
    console.error('CV upload error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to upload CV' 
    });
  }
});

// Delete CV file
router.delete('/cv', authenticateToken, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { cvUrl: true }
    });

    // Delete CV from R2 if exists
    if (currentUser && currentUser.cvUrl) {
      try {
        const key = extractKeyFromUrl(currentUser.cvUrl);
        if (key) {
          await deleteFromR2(key);
          console.log('CV deleted from R2:', key);
        }
      } catch (error) {
        console.log('CV file not found or could not be deleted:', error.message);
      }
    }

    // Remove CV URL from user profile
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { cvUrl: null }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'CV deleted successfully',
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('CV deletion error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete CV' 
    });
  }
});

// Upload portfolio file
router.post('/portfolio-file', authenticateToken, documentUpload.single('portfolioFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No file uploaded' 
      });
    }

    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
    // Delete old portfolio file from R2 if exists
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { portfolioFileUrl: true }
    });

    if (currentUser && currentUser.portfolioFileUrl) {
      try {
        const oldKey = extractKeyFromUrl(currentUser.portfolioFileUrl);
        if (oldKey) {
          await deleteFromR2(oldKey);
          console.log('Old portfolio file deleted from R2:', oldKey);
        }
      } catch (error) {
        console.log('Old portfolio file not found or could not be deleted:', error.message);
      }
    }

    // Generate unique filename for R2
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(req.file.originalname);
    const key = `portfolio-files/portfolio-${req.user.userId}-${uniqueSuffix}${ext}`;
    
    // Upload to R2
    const portfolioFileUrl = await uploadToR2(req.file.buffer, key, req.file.mimetype);
    
    // Update user with new portfolio file URL
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { portfolioFileUrl: portfolioFileUrl }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Portfolio file uploaded successfully',
      user: sanitizeUser(userWithoutPassword),
      portfolioFileUrl: portfolioFileUrl
    });
  } catch (error) {
    console.error('Portfolio file upload error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to upload portfolio file' 
    });
  }
});

// Delete portfolio file
router.delete('/portfolio-file', authenticateToken, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { portfolioFileUrl: true }
    });

    // Delete portfolio file from R2 if exists
    if (currentUser && currentUser.portfolioFileUrl) {
      try {
        const key = extractKeyFromUrl(currentUser.portfolioFileUrl);
        if (key) {
          await deleteFromR2(key);
          console.log('Portfolio file deleted from R2:', key);
        }
      } catch (error) {
        console.log('Portfolio file not found or could not be deleted:', error.message);
      }
    }

    // Remove portfolio file URL from user profile
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { portfolioFileUrl: null }
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Portfolio file deleted successfully',
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('Portfolio file deletion error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete portfolio file' 
    });
  }
});

// Upload company logo
router.post('/upload-company-logo', authenticateToken, upload.single('logo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    // Check if user is a company
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { userType: true }
    });

    if (!user || user.userType !== 'company') {
      return res.status(403).json({
        success: false,
        message: 'Only company users can upload logos'
      });
    }

    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(req.file.originalname);
    const key = `company-logos/logo-${req.user.userId}-${uniqueSuffix}${ext}`;

    // Upload to R2
    const logoUrl = await uploadToR2(req.file.buffer, key, req.file.mimetype);

    // Update or create company record with logo
    const company = await prisma.company.upsert({
      where: { userId: req.user.userId },
      update: { logo: logoUrl },
      create: {
        userId: req.user.userId,
        companyName: 'Company', // Will be updated later
        logo: logoUrl
      }
    });

    res.json({
      success: true,
      message: 'Company logo uploaded successfully',
      logoUrl: logoUrl
    });
  } catch (error) {
    console.error('Company logo upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload company logo'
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

    // Delete avatar from R2 if exists
    if (currentUser && currentUser.profilePicture) {
      try {
        const key = extractKeyFromUrl(currentUser.profilePicture);
        if (key) {
          await deleteFromR2(key);
          console.log('Avatar deleted from R2:', key);
        }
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
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('Avatar deletion error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete avatar' 
    });
  }
});

// Delete user account (admin only)
router.delete('/account/:userId', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
    const { userId } = req.params;
    
    // Prevent admins from deleting themselves
    if (userId === req.user.userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete your own account through this endpoint' 
      });
    }
    
    // Get user data before deletion for cleanup
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { profilePicture: true }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Delete avatar from R2 if exists
    if (user.profilePicture) {
      try {
        const key = extractKeyFromUrl(user.profilePicture);
        if (key) {
          await deleteFromR2(key);
          console.log('Avatar deleted from R2 during account deletion:', key);
        }
      } catch (error) {
        console.log('Avatar file not found or could not be deleted during account deletion:', error.message);
      }
    }

    // Delete user account (cascade will handle related records)
    await prisma.user.delete({
      where: { id: userId }
    });

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete account',
      error: error.message
    });
  }
});

// Get user profile by username
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const prisma = req.prisma || new (require('@prisma/client').PrismaClient)();
    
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
    
    // Build where clause - only include id lookup if username matches UUID v4 format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const whereClause = uuidRegex.test(username) 
      ? { OR: [{ username: username }, { id: username }] }
      : { username: username };
    
    const user = await prisma.user.findFirst({
      where: whereClause,
      include: {
        company: true
      }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    // Redact email and phone if not authenticated
    if (!isAuthenticated) {
      user.email = undefined;
      user.phoneNumber = undefined;
    }

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('Get user by username error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get user profile',
      error: error.message
    });
  }
});

module.exports = router;
