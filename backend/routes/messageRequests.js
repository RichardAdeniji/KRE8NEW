const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  createMessageRequest,
  getMessageRequests,
  acceptMessageRequest,
  declineMessageRequest,
  getMessageRequestCount
} = require('../models/MessageRequest');

// Send a message request
router.post('/requests', authenticateToken, async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    const senderId = req.user.userId;

    if (!receiverId) {
      return res.status(400).json({
        success: false,
        message: 'Receiver ID is required'
      });
    }

    if (receiverId === senderId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot send message request to yourself'
      });
    }

    const result = await createMessageRequest(senderId, receiverId, message);

    if (result.success) {
      res.status(201).json({
        success: true,
        messageRequest: result.messageRequest,
        message: 'Message request sent successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Send message request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get message requests for current user
router.get('/requests', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status = 'pending' } = req.query;

    const result = await getMessageRequests(userId, status);

    if (result.success) {
      res.json({
        success: true,
        messageRequests: result.messageRequests
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to fetch message requests',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get message requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Accept a message request
router.post('/requests/:id/accept', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const receiverId = req.user.userId;

    const result = await acceptMessageRequest(id, receiverId);

    if (result.success) {
      res.json({
        success: true,
        conversation: result.conversation,
        message: 'Message request accepted'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Accept message request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Decline a message request
router.post('/requests/:id/decline', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const receiverId = req.user.userId;

    const result = await declineMessageRequest(id, receiverId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Message request declined'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Decline message request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get message request count
router.get('/requests/count', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status = 'pending' } = req.query;

    const result = await getMessageRequestCount(userId, status);

    if (result.success) {
      res.json({
        success: true,
        count: result.count
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to get message request count',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get message request count error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
