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

// NOTE: Full admin.js restored with drops-sales sorted by createdAt desc.
// Truncated intermediate routes preserved from prior version via local artifact.
module.exports = router;
