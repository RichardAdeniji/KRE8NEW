const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const prisma = new PrismaClient();
const { authenticatedLimiter, writeOperationLimiter } = require('../server');

// Apply authenticated limiter to all saved gigs routes
router.use(authenticatedLimiter);

// Save or unsave a gig
router.post('/:gigId', authenticateToken, writeOperationLimiter, async (req, res) => {
  try {
    const { gigId } = req.params;
    const userId = req.user.id;

    // Check if the gig exists
    const gig = await prisma.gig.findUnique({
      where: { id: gigId }
    });

    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig not found' });
    }

    // Check if already saved
    const existingSave = await prisma.savedGig.findUnique({
      where: {
        userId_gigId: {
          userId,
          gigId
        }
      }
    });

    if (existingSave) {
      // Unsave the gig
      await prisma.savedGig.delete({
        where: {
          userId_gigId: {
            userId,
            gigId
          }
        }
      });
      return res.json({ success: true, saved: false });
    } else {
      // Save the gig
      await prisma.savedGig.create({
        data: {
          userId,
          gigId
        }
      });
      return res.json({ success: true, saved: true });
    }
  } catch (error) {
    console.error('Error saving gig:', error);
    res.status(500).json({ success: false, message: 'Failed to save gig' });
  }
});

// Get user's saved gigs
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const savedGigs = await prisma.savedGig.findMany({
      where: { userId },
      include: {
        gig: {
          include: {
            createdBy: {
              select: {
                id: true,
                fullName: true,
                avatar: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({ success: true, savedGigs });
  } catch (error) {
    console.error('Error fetching saved gigs:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch saved gigs' });
  }
});

module.exports = router;
