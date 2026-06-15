const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getUnreadNotificationCount
} = require('../models/Notification');
const { authenticatedLimiter, writeOperationLimiter } = require('../server');

// Apply authenticated limiter to all notifications routes
router.use(authenticatedLimiter);

// Get user's notifications
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const result = await getUserNotifications(userId, page, limit);

    if (result.success) {
      res.json({
        success: true,
        notifications: result.notifications,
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
        message: 'Failed to fetch notifications',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get unread notification count
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const result = await getUnreadNotificationCount(userId);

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
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Mark notification as read
router.put('/:id/read', authenticateToken, writeOperationLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const result = await markNotificationAsRead(id, userId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Notification marked as read'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Mark all notifications as read
router.put('/mark-all-read', authenticateToken, writeOperationLimiter, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await markAllNotificationsAsRead(userId);

    if (result.success) {
      res.json({
        success: true,
        message: 'All notifications marked as read'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to mark notifications as read',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Delete a notification
router.delete('/:id', authenticateToken, writeOperationLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const result = await deleteNotification(id, userId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Notification deleted'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
