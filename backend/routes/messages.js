const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  createConversation,
  getUserConversations,
  getConversationById,
  getConversationMessages,
  sendMessage,
  getUnreadMessageCount,
  createGigConversation
} = require('../models/Message');
const { authenticatedLimiter, writeOperationLimiter } = require('../server');

// Apply authenticated limiter to all messages routes
router.use(authenticatedLimiter);

// Get user's conversations
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const result = await getUserConversations(userId);

    if (result.success) {
      res.json({
        success: true,
        conversations: result.conversations
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to fetch conversations',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get conversation by ID
router.get('/conversations/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const result = await getConversationById(id, userId);

    if (result.success) {
      res.json({
        success: true,
        conversation: result.conversation
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get messages for a conversation
router.get('/conversations/:id/messages', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    const result = await getConversationMessages(id, userId, page, limit);

    if (result.success) {
      res.json({
        success: true,
        messages: result.messages,
        pagination: {
          total: result.total,
          totalPages: result.totalPages,
          currentPage: result.currentPage,
          limit: limit
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Get conversation messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Send a message
router.post('/conversations/:id/messages', authenticateToken, writeOperationLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { content, messageType = 'text' } = req.body;
    const senderId = req.user.userId;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
      });
    }

    const result = await sendMessage(id, senderId, content.trim(), messageType);

    if (result.success) {
      res.status(201).json({
        success: true,
        message: result.message
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Create a new conversation
router.post('/conversations', authenticateToken, writeOperationLimiter, async (req, res) => {
  try {
    const { participantIds, gigId } = req.body;
    const currentUserId = req.user.userId;

    if (!participantIds || !Array.isArray(participantIds) || participantIds.length < 1) {
      return res.status(400).json({
        success: false,
        message: 'At least 1 other participant is required'
      });
    }

    // Ensure current user is included in participants
    if (!participantIds.includes(currentUserId)) {
      participantIds.push(currentUserId);
    }

    const result = await createConversation(participantIds, gigId);

    if (result.success) {
      res.status(201).json({
        success: true,
        conversation: result.conversation
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to create conversation',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Create conversation for gig application
router.post('/gig/:gigId/conversation', authenticateToken, writeOperationLimiter, async (req, res) => {
  try {
    const { gigId } = req.params;
    const applicantId = req.user.userId;

    // Get gig details to find the creator
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    const gig = await prisma.gig.findUnique({
      where: { id: gigId },
      select: { createdById: true }
    });

    if (!gig) {
      return res.status(404).json({
        success: false,
        message: 'Gig not found'
      });
    }

    if (gig.createdById === applicantId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create conversation with yourself'
      });
    }

    const result = await createGigConversation(gigId, applicantId, gig.createdById);

    if (result.success) {
      res.status(201).json({
        success: true,
        conversation: result.conversation
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to create conversation',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Create gig conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get unread message count
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const result = await getUnreadMessageCount(userId);

    if (result.success) {
      res.json({
        success: true,
        count: result.count
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to get unread count',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get unread message count error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
