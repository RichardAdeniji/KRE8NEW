const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  createGig,
  getGigById,
  getGigsByUserId,
  getAllGigs,
  updateGig,
  deleteGig
} = require('../models/Gig');

// Create a new gig
router.post('/', authenticateToken, async (req, res) => {
  try {
    const gigData = {
      ...req.body,
      userId: req.user.userId
    };
    
    const result = await createGig(gigData);
    
    if (result.success) {
      res.status(201).json({
        success: true,
        message: 'Gig created successfully',
        gig: result.gig
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to create gig',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Create gig error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get all gigs with pagination and filters
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    // Extract filters from query params
    const filters = {};
    
    if (req.query.search) {
      filters.search = req.query.search;
    }
    
    if (req.query.category) {
      filters.category = req.query.category;
    }
    
    // Budget filter parsing
    if (req.query.budget) {
      const budget = req.query.budget;
      if (budget === 'Under $50') {
        filters.maxPrice = 50;
      } else if (budget === '$50 - $100') {
        filters.minPrice = 50;
        filters.maxPrice = 100;
      } else if (budget === '$100 - $500') {
        filters.minPrice = 100;
        filters.maxPrice = 500;
      } else if (budget === '$500+') {
        filters.minPrice = 500;
      }
    }
    
    const result = await getAllGigs(page, limit, filters);
    
    if (result.success) {
      res.json({
        success: true,
        gigs: result.gigs,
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
        message: 'Failed to fetch gigs',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get gigs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get a single gig by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await getGigById(id);
    
    if (result.success) {
      if (result.gig) {
        res.json({
          success: true,
          gig: result.gig
        });
      } else {
        res.status(404).json({
          success: false,
          message: 'Gig not found'
        });
      }
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to fetch gig',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get gig error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get gigs by user ID
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await getGigsByUserId(userId);
    
    if (result.success) {
      res.json({
        success: true,
        gigs: result.gigs
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to fetch user gigs',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get user gigs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update a gig
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    // First, verify the user owns the gig
    const gigResult = await getGigById(id);
    
    if (!gigResult.success || !gigResult.gig) {
      return res.status(404).json({
        success: false,
        message: 'Gig not found'
      });
    }
    
    if (gigResult.gig.createdById !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this gig'
      });
    }
    
    const result = await updateGig(id, updateData);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Gig updated successfully',
        gig: result.gig
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to update gig',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Update gig error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update gig status (complete, pause, reactivate)
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    // Validate status
    const validStatuses = ['active', 'paused', 'completed'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: active, paused, completed'
      });
    }
    
    // Verify the user owns the gig
    const gigResult = await getGigById(id);
    
    if (!gigResult.success || !gigResult.gig) {
      return res.status(404).json({
        success: false,
        message: 'Gig not found'
      });
    }
    
    if (gigResult.gig.createdById !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this gig'
      });
    }
    
    // Update only the status
    const result = await updateGig(id, { status });
    
    if (result.success) {
      res.json({
        success: true,
        message: `Gig ${status === 'completed' ? 'marked as completed' : status === 'paused' ? 'paused' : 'reactivated'} successfully`,
        gig: result.gig
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to update gig status',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Update gig status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Delete a gig
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // First, verify the user owns the gig
    const gigResult = await getGigById(id);
    
    if (!gigResult.success || !gigResult.gig) {
      return res.status(404).json({
        success: false,
        message: 'Gig not found'
      });
    }
    
    if (gigResult.gig.createdById !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this gig'
      });
    }
    
    const result = await deleteGig(id);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Gig deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to delete gig',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Delete gig error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
