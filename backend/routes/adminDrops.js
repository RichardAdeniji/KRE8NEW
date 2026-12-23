const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { updateDrop, deleteDrop } = require('../services/dropService');
const prisma = new PrismaClient();

/**
 * GET /api/admin/drops
 * List all drops with creator + basic stats.
 */
router.get('/drops', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || 'all').trim().toLowerCase();
    const skip = (page - 1) * limit;

    const where = {};
    if (status && status !== 'all') {
      where.status = status;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
        { creator: { username: { contains: q, mode: 'insensitive' } } },
        { creator: { fullName: { contains: q, mode: 'insensitive' } } },
        { creator: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [drops, totalCount] = await Promise.all([
      prisma.drop.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          creator: {
            select: {
              id: true,
              fullName: true,
              username: true,
              email: true,
              profilePicture: true,
            },
          },
          assets: {
            select: {
              id: true,
              assetType: true,
              contentType: true,
              fileName: true,
              streamStatus: true,
              thumbnailUrl: true,
            },
            orderBy: { sortOrder: 'asc' },
            take: 6,
          },
          _count: {
            select: {
              purchases: true,
              entitlements: true,
              likes: true,
            },
          },
        },
      }),
      prisma.drop.count({ where }),
    ]);

    res.json({
      success: true,
      drops,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
    });
  } catch (error) {
    console.error('Admin list drops error:', error);
    res.status(500).json({ success: false, message: 'Failed to list drops' });
  }
});

/**
 * PUT /api/admin/drops/:id
 * Edit any user's drop (admin).
 */
router.put('/drops/:id', async (req, res) => {
  try {
    const dropId = req.params.id;
    const existing = await prisma.drop.findUnique({ where: { id: dropId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Drop not found' });
    }

    const body = req.body || {};
    const result = await updateDrop(prisma, dropId, existing.creatorId, body);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    const adminPatch = {};
    if (body.status !== undefined) {
      const allowed = ['draft', 'scheduled', 'live', 'closed', 'removed'];
      const st = String(body.status).toLowerCase();
      if (allowed.includes(st)) adminPatch.status = st;
    }
    if (body.adminNotes !== undefined) {
      adminPatch.adminNotes = body.adminNotes == null ? null : String(body.adminNotes);
    }

    let drop = result.drop;
    if (Object.keys(adminPatch).length) {
      drop = await prisma.drop.update({
        where: { id: dropId },
        data: adminPatch,
        include: {
          assets: true,
          creator: {
            select: {
              id: true,
              fullName: true,
              username: true,
              profilePicture: true,
              email: true,
            },
          },
        },
      });
      await prisma.dropEvent.create({
        data: {
          dropId,
          eventType: 'admin_updated',
          actorId: req.user.userId,
          metadata: JSON.stringify({ fields: Object.keys(adminPatch) }),
        },
      });
    }

    res.json({ success: true, drop });
  } catch (error) {
    console.error('Admin update drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to update drop' });
  }
});

/**
 * DELETE /api/admin/drops/:id
 * Soft/hard remove any user's drop (admin).
 */
router.delete('/drops/:id', async (req, res) => {
  try {
    const dropId = req.params.id;
    const existing = await prisma.drop.findUnique({ where: { id: dropId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Drop not found' });
    }

    const result = await deleteDrop(prisma, dropId, existing.creatorId);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    try {
      await prisma.dropEvent.create({
        data: {
          dropId,
          eventType: 'admin_removed',
          actorId: req.user.userId,
          metadata: JSON.stringify({
            mode: result.mode || 'unknown',
            asAdmin: true,
          }),
        },
      });
    } catch (e) {
      // hard-deleted drops may not accept events
    }

    res.json({
      success: true,
      mode: result.mode,
      message:
        result.mode === 'soft'
          ? 'Drop removed from public view. Existing buyers keep access.'
          : 'Drop deleted permanently.',
    });
  } catch (error) {
    console.error('Admin delete drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete drop' });
  }
});

module.exports = router;
