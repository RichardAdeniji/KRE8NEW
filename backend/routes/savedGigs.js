const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');
const { withRlsContext, contextFromReq } = require('../lib/rls');

// Save or unsave a gig
router.post('/:gigId', authenticateToken, async (req, res) => {
  try {
    const { gigId } = req.params;
    const userId = req.user.id || req.user.userId;
    const ctx = contextFromReq(req);

    const result = await withRlsContext(prisma, ctx, async (tx) => {
      const gig = await tx.gig.findUnique({
        where: { id: gigId },
      });

      if (!gig) {
        return { notFound: true };
      }

      const existingSave = await tx.savedGig.findUnique({
        where: {
          userId_gigId: {
            userId,
            gigId,
          },
        },
      });

      if (existingSave) {
        await tx.savedGig.delete({
          where: {
            userId_gigId: {
              userId,
              gigId,
            },
          },
        });
        return { saved: false };
      }

      await tx.savedGig.create({
        data: {
          userId,
          gigId,
        },
      });
      return { saved: true };
    });

    if (result.notFound) {
      return res.status(404).json({ success: false, message: 'Gig not found' });
    }

    return res.json({ success: true, saved: result.saved });
  } catch (error) {
    console.error('Error saving gig:', error);
    res.status(500).json({ success: false, message: 'Failed to save gig' });
  }
});

// Get user's saved gigs
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const ctx = contextFromReq(req);

    const savedGigs = await withRlsContext(prisma, ctx, (tx) =>
      tx.savedGig.findMany({
        where: { userId },
        include: {
          gig: {
            include: {
              createdBy: {
                select: {
                  id: true,
                  fullName: true,
                  profilePicture: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
    );

    res.json({ success: true, savedGigs });
  } catch (error) {
    console.error('Error fetching saved gigs:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch saved gigs' });
  }
});

module.exports = router;
