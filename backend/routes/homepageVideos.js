const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const multer = require('multer');
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

const prisma = new PrismaClient();

// Configure S3
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME || 'kre8-uploads';

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only MP4, WebM, and OGG videos are allowed.'));
    }
  }
});

/**
 * GET /api/homepage-videos
 * Public route to fetch active homepage videos
 */
router.get('/api/homepage-videos', async (req, res) => {
  try {
    const videos = await prisma.homepageVideo.findMany({
      where: {
        isActive: true
      },
      orderBy: {
        order: 'asc'
      }
    });

    res.json({
      success: true,
      videos: videos
    });
  } catch (error) {
    console.error('Error fetching homepage videos:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch homepage videos',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/homepage-videos
 * Admin route to fetch all homepage videos (including inactive)
 */
router.get('/api/admin/homepage-videos', authenticateToken, isAdmin, async (req, res) => {
  try {
    const videos = await prisma.homepageVideo.findMany({
      orderBy: {
        order: 'asc'
      }
    });

    res.json({
      success: true,
      videos: videos
    });
  } catch (error) {
    console.error('Error fetching homepage videos:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch homepage videos',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/homepage-videos
 * Admin route to upload a new homepage video
 */
router.post('/api/admin/homepage-videos', authenticateToken, isAdmin, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No video file provided'
      });
    }

    // Check maximum limit (4 videos)
    const videoCount = await prisma.homepageVideo.count();
    if (videoCount >= 4) {
      return res.status(400).json({
        success: false,
        message: 'Maximum of 4 videos allowed. Delete or deactivate a video first.'
      });
    }

    // Upload to S3
    const fileName = `homepage-videos/${Date.now()}-${req.file.originalname}`;
    const publicId = fileName;

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileName,
      Body: req.file.buffer,
      ContentType: req.file.mimetype
    });

    await s3Client.send(command);

    // Construct the URL
    const url = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${fileName}`;

    // Get the next order value
    const maxOrder = await prisma.homepageVideo.findFirst({
      orderBy: {
        order: 'desc'
      },
      select: {
        order: true
      }
    });

    const nextOrder = maxOrder ? maxOrder.order + 1 : 0;

    // Save to database
    const video = await prisma.homepageVideo.create({
      data: {
        url: url,
        publicId: publicId,
        order: nextOrder,
        isActive: true
      }
    });

    res.json({
      success: true,
      message: 'Video uploaded successfully',
      video: video
    });
  } catch (error) {
    console.error('Error uploading homepage video:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload video',
      error: error.message
    });
  }
});

/**
 * PUT /api/admin/homepage-videos/:id/toggle
 * Admin route to toggle active status of a video
 */
router.put('/api/admin/homepage-videos/:id/toggle', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const video = await prisma.homepageVideo.findUnique({
      where: { id }
    });

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    const updatedVideo = await prisma.homepageVideo.update({
      where: { id },
      data: {
        isActive: !video.isActive
      }
    });

    res.json({
      success: true,
      message: `Video ${updatedVideo.isActive ? 'activated' : 'deactivated'}`,
      video: updatedVideo
    });
  } catch (error) {
    console.error('Error toggling video status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle video status',
      error: error.message
    });
  }
});

/**
 * PUT /api/admin/homepage-videos/reorder
 * Admin route to reorder videos
 */
router.put('/api/admin/homepage-videos/reorder', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { videoIds } = req.body;

    if (!Array.isArray(videoIds)) {
      return res.status(400).json({
        success: false,
        message: 'videoIds must be an array'
      });
    }

    // Update each video's order
    const updates = videoIds.map((id, index) =>
      prisma.homepageVideo.update({
        where: { id },
        data: { order: index }
      })
    );

    await Promise.all(updates);

    res.json({
      success: true,
      message: 'Videos reordered successfully'
    });
  } catch (error) {
    console.error('Error reordering videos:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reorder videos',
      error: error.message
    });
  }
});

/**
 * DELETE /api/admin/homepage-videos/:id
 * Admin route to delete a video
 */
router.delete('/api/admin/homepage-videos/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const video = await prisma.homepageVideo.findUnique({
      where: { id }
    });

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Delete from S3 if publicId exists
    if (video.publicId) {
      try {
        const command = new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: video.publicId
        });
        await s3Client.send(command);
      } catch (s3Error) {
        console.error('Error deleting from S3:', s3Error);
        // Continue with database deletion even if S3 deletion fails
      }
    }

    // Delete from database
    await prisma.homepageVideo.delete({
      where: { id }
    });

    // Reorder remaining videos
    const remainingVideos = await prisma.homepageVideo.findMany({
      orderBy: {
        order: 'asc'
      }
    });

    const reorderUpdates = remainingVideos.map((video, index) =>
      prisma.homepageVideo.update({
        where: { id: video.id },
        data: { order: index }
      })
    );

    await Promise.all(reorderUpdates);

    res.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting video:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete video',
      error: error.message
    });
  }
});

module.exports = router;
