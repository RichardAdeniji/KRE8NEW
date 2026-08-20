const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const {
  createGig,
  getGigById,
  getGigsByUserId,
  getAllGigs,
  updateGig,
  deleteGig,
  createGigApplication,
  getGigApplications,
  getUserApplications,
  updateApplicationStatus
} = require('../models/Gig');
const {
  createApplicationAcceptedNotification,
  createApplicationRejectedNotification,
  createNewApplicationNotification,
  createContactIntentNotification
} = require('../models/Notification');

const prisma = new PrismaClient();

// Track gig click/view (public endpoint)
router.post('/:id/click', async (req, res) => {
  try {
    const { id } = req.params;
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    let userId = null;
    if (token) {
      const jwt = require('jsonwebtoken');
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-this-in-production');
        userId = decoded.userId || decoded.id;
      } catch (err) {
        // Invalid token, proceed without user tracking
      }
    }

    // Get IP address and user agent
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    // Create click record
    await prisma.gigClick.create({
      data: {
        gigId: id,
        userId,
        ipAddress,
        userAgent
      }
    });

    res.json({
      success: true,
      message: 'Click recorded'
    });
  } catch (error) {
    console.error('Error recording gig click:', error);
    // Don't fail the request if click tracking fails
    res.json({
      success: true,
      message: 'Click recorded (with errors)'
    });
  }
});

// Create a new gig (Supports both authenticated and guest users)
router.post('/', async (req, res) => {
  try {
    // Check for authentication token
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    let userId = null;
    if (token) {
      const jwt = require('jsonwebtoken');
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-this-in-production');
        userId = decoded.userId;
      } catch (err) {
        console.log('Invalid token provided for gig creation, treating as guest');
      }
    }

    const gigData = {
      ...req.body,
      userId
    };
    
    // Validate guest info if not logged in
    if (!userId) {
      if (!gigData.guestName || !gigData.guestEmail) {
        return res.status(400).json({
          success: false,
          message: 'Guest name and email are required for anonymous postings'
        });
      }
    }

    const result = await createGig(gigData);
    
    if (result.success) {
      res.status(201).json({
        success: true,
        message: userId ? 'Gig created successfully' : 'Guest gig created successfully',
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
    
    // Location filter
    if (req.query.location) {
      filters.location = req.query.location;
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
        // If requester is not authenticated, don't reveal the full description
        // (Frontend should also gate it, but enforce it here too.)
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        let isAuthenticated = false;

        if (token) {
          const jwt = require('jsonwebtoken');
          try {
            jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-this-in-production');
            isAuthenticated = true;
          } catch {
            isAuthenticated = false;
          }
        }

        const safeGig = { ...result.gig };
        if (!isAuthenticated) {
          safeGig.description = null;
          safeGig.requirements = null;
          safeGig.guestEmail = null;
          safeGig.guestPhone = null;
        }

        res.json({
          success: true,
          gig: safeGig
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

// Get current user's applications
router.get('/my-applications', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const result = await getUserApplications(userId);

    if (result.success) {
      res.json({
        success: true,
        applications: result.applications
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to fetch applications',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get user applications error:', error);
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

// Apply to a gig
router.post('/:id/apply', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { message, proposedRate, proposedDeliveryTime, portfolioLink } = req.body;
    const applicantId = req.user.userId;

    // Check if gig exists and is active
    const gigResult = await getGigById(id);
    if (!gigResult.success || !gigResult.gig) {
      return res.status(404).json({
        success: false,
        message: 'Gig not found'
      });
    }

    if (gigResult.gig.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Gig is not accepting applications'
      });
    }

    // Check if user is the gig creator
    if (gigResult.gig.createdById === applicantId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot apply to your own gig'
      });
    }

    // Check if user already applied
    const existingApps = await getUserApplications(applicantId);
    if (existingApps.success) {
      const alreadyApplied = existingApps.applications.some(app => app.gigId === id);
      if (alreadyApplied) {
        return res.status(400).json({
          success: false,
          message: 'You have already applied to this gig'
        });
      }
    }

    const applicationData = {
      gigId: id,
      applicantId: applicantId,
      message: message || '',
      proposedRate: proposedRate || null,
      proposedDeliveryTime: proposedDeliveryTime || null,
      portfolioLink: portfolioLink || null,
      status: 'pending'
    };

    const result = await createGigApplication(applicationData);

    if (result.success) {
      // Create notification for gig creator
      await createNewApplicationNotification(result.application);
      
      res.status(201).json({
        success: true,
        message: 'Application submitted successfully',
        application: result.application
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to submit application',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Apply to gig error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get applications for a specific gig (creator only)
router.get('/:id/applications', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Verify the user owns the gig
    const gigResult = await getGigById(id);
    if (!gigResult.success || !gigResult.gig) {
      return res.status(404).json({
        success: false,
        message: 'Gig not found'
      });
    }

    if (gigResult.gig.createdById !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view applications for this gig'
      });
    }

    const result = await getGigApplications(id);

    if (result.success) {
      res.json({
        success: true,
        applications: result.applications
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to fetch applications',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Get gig applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update application status (accept/reject)
router.put('/applications/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.userId;

    // Validate status
    const validStatuses = ['accepted', 'rejected'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: accepted, rejected'
      });
    }

    // Get application details directly from database
    const application = await prisma.gigApplication.findUnique({
      where: { id },
      include: {
        gig: {
          select: {
            id: true,
            title: true,
            createdById: true,
            companyName: true,
            createdBy: {
              select: {
                id: true,
                fullName: true,
                company: {
                  select: {
                    companyName: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    // Verify the user owns the gig this application is for
    if (application.gig.createdById !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this application'
      });
    }

    const result = await updateApplicationStatus(id, status);

    if (result.success) {
      // Send notification to the applicant
      const application = result.application;
      if (status === 'accepted') {
        await createApplicationAcceptedNotification(application);
      } else if (status === 'rejected') {
        await createApplicationRejectedNotification(application);
      }

      res.json({
        success: true,
        message: `Application ${status} successfully`,
        application: result.application
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to update application status',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Update application status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Record contact intent (when client views applicant contact details)
router.post('/applications/:id/contact-intent', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { contactMethod } = req.body; // 'email' or 'phone'
    const userId = req.user.userId;

    // Validate contact method
    const validMethods = ['email', 'phone'];
    if (!contactMethod || !validMethods.includes(contactMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid contact method. Must be one of: email, phone'
      });
    }

    // Get application details
    const application = await prisma.gigApplication.findUnique({
      where: { id },
      include: {
        gig: {
          select: {
            id: true,
            title: true,
            createdById: true,
            companyName: true,
            createdBy: {
              select: {
                id: true,
                fullName: true,
                company: {
                  select: {
                    companyName: true
                  }
                }
              }
            }
          }
        },
        applicant: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    // Verify the user owns the gig this application is for
    if (application.gig.createdById !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this application'
      });
    }

    // Create notification for the applicant
    const companyName = application.gig.companyName || application.gig.createdBy?.company?.companyName || application.gig.createdBy?.fullName || 'A company';
    await createContactIntentNotification(application.applicantId, companyName, contactMethod);

    res.json({
      success: true,
      message: 'Contact intent recorded'
    });
  } catch (error) {
    console.error('Contact intent error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
