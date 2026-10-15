const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { uploadToR2, getSignedR2Url } = require('../services/storage');
const {
  createDrop,
  updateDrop,
  publishDrop,
  closeDrop,
  getDropByIdOrSlug,
  listPublicDrops,
  listCreatorDrops,
  isDropOnSale,
} = require('../services/dropService');
const {
  hasEntitlement,
  listBuyerEntitlements,
} = require('../services/entitlementService');

// Memory storage → R2
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB for drop content
  fileFilter: (req, file, cb) => {
    // Allow common creative formats
    const allowed = [
      'image/',
      'video/',
      'audio/',
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ];
    const ok = allowed.some((p) => file.mimetype.startsWith(p) || file.mimetype === p);
    if (ok) cb(null, true);
    else cb(new Error('Unsupported file type'), false);
  },
});

// ─────────────────────────────────────────────────────────────
// Public: list live / closed Drops
// ─────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 12, 50);
    const { category, search } = req.query;

    const result = await listPublicDrops(req.prisma, { page, limit, category, search });
    res.json(result);
  } catch (error) {
    console.error('List public drops error:', error);
    res.status(500).json({ success: false, message: 'Failed to list drops' });
  }
});

// ─────────────────────────────────────────────────────────────
// Authenticated: My Library (purchased Drops)
// ─────────────────────────────────────────────────────────────
router.get('/library', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const result = await listBuyerEntitlements(req.prisma, req.user.userId, { page, limit });
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Library error:', error);
    res.status(500).json({ success: false, message: 'Failed to load library' });
  }
});

// ─────────────────────────────────────────────────────────────
// Authenticated: Creator's own Drops
// ─────────────────────────────────────────────────────────────
router.get('/mine', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const { status } = req.query;
    const result = await listCreatorDrops(req.prisma, req.user.userId, { page, limit, status });
    res.json(result);
  } catch (error) {
    console.error('List creator drops error:', error);
    res.status(500).json({ success: false, message: 'Failed to list your drops' });
  }
});

// ─────────────────────────────────────────────────────────────
// Public / authenticated: single Drop by id or slug
// ─────────────────────────────────────────────────────────────
router.get('/:idOrSlug', async (req, res) => {
  try {
    let viewerId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(
          authHeader.split(' ')[1],
          process.env.JWT_SECRET || 'your-secret-key-change-this-in-production'
        );
        viewerId = decoded.userId;
      } catch {
        // ignore invalid token for public view
      }
    }

    const result = await getDropByIdOrSlug(req.prisma, req.params.idOrSlug, { viewerId });
    if (!result.success) {
      return res.status(result.status || 404).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Get drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch drop' });
  }
});

// ─────────────────────────────────────────────────────────────
// Create Drop (authenticated creator)
// ─────────────────────────────────────────────────────────────
router.post('/', authenticateToken, async (req, res) => {
  try {
    const result = await createDrop(req.prisma, req.user.userId, req.body);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.status(201).json(result);
  } catch (error) {
    console.error('Create drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to create drop' });
  }
});

// ─────────────────────────────────────────────────────────────
// Update Drop (owner, draft/scheduled only)
// ─────────────────────────────────────────────────────────────
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await updateDrop(req.prisma, req.params.id, req.user.userId, req.body);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Update drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to update drop' });
  }
});

// ─────────────────────────────────────────────────────────────
// Publish Drop
// ─────────────────────────────────────────────────────────────
router.post('/:id/publish', authenticateToken, async (req, res) => {
  try {
    const result = await publishDrop(req.prisma, req.params.id, req.user.userId);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Publish drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to publish drop' });
  }
});

// ─────────────────────────────────────────────────────────────
// Close Drop (stop new sales)
// ─────────────────────────────────────────────────────────────
router.post('/:id/close', authenticateToken, async (req, res) => {
  try {
    const result = await closeDrop(req.prisma, req.params.id, req.user.userId, req.body?.reason);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Close drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to close drop' });
  }
});

// ─────────────────────────────────────────────────────────────
// Upload asset (cover / preview / content)
// ─────────────────────────────────────────────────────────────
router.post('/:id/assets', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const dropId = req.params.id;
    const { assetType = 'content', accessLevel } = req.body;

    const drop = await req.prisma.drop.findUnique({ where: { id: dropId } });
    if (!drop) {
      return res.status(404).json({ success: false, message: 'Drop not found' });
    }
    if (drop.creatorId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (!['draft', 'scheduled'].includes(drop.status)) {
      return res.status(400).json({
        success: false,
        message: 'Assets can only be added while the Drop is draft or scheduled',
      });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const resolvedAccess =
      accessLevel ||
      (assetType === 'cover' || assetType === 'preview' ? 'public' : 'private');

    const keyPrefix =
      resolvedAccess === 'private' ? `drops/private/${dropId}` : `drops/public/${dropId}`;
    const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${keyPrefix}/${Date.now()}-${safeName}`;

    // Upload to R2
    const publicUrl = await uploadToR2(req.file.buffer, storageKey, req.file.mimetype);

    const asset = await req.prisma.dropAsset.create({
      data: {
        dropId,
        storageKey,
        fileName: req.file.originalname,
        contentType: req.file.mimetype,
        fileSize: req.file.size,
        assetType,
        accessLevel: resolvedAccess,
      },
    });

    // If this is a cover and no coverImage set yet, set it
    if (assetType === 'cover' && !drop.coverImage && resolvedAccess !== 'private') {
      await req.prisma.drop.update({
        where: { id: dropId },
        data: { coverImage: publicUrl },
      });
    }

    res.status(201).json({
      success: true,
      asset: {
        ...asset,
        // Only return public URL for public/preview assets
        url: resolvedAccess === 'private' ? undefined : publicUrl,
      },
    });
  } catch (error) {
    console.error('Upload drop asset error:', error);
    res.status(500).json({ success: false, message: error.message || 'Upload failed' });
  }
});

// ─────────────────────────────────────────────────────────────
// Get signed download URL (entitlement required for private assets)
// ─────────────────────────────────────────────────────────────
router.get('/:id/assets/:assetId/download', authenticateToken, async (req, res) => {
  try {
    const { id: dropId, assetId } = req.params;
    const userId = req.user.userId;

    const asset = await req.prisma.dropAsset.findFirst({
      where: { id: assetId, dropId },
      include: { drop: { select: { creatorId: true } } },
    });

    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }

    const isOwner = asset.drop.creatorId === userId;
    const isPublicish = asset.accessLevel === 'public' || asset.accessLevel === 'preview';

    if (!isPublicish && !isOwner) {
      const entitled = await hasEntitlement(req.prisma, userId, dropId);
      if (!entitled) {
        return res.status(403).json({
          success: false,
          message: 'Purchase required to access this content',
        });
      }
    }

    // Short-lived signed URL (1 hour)
    const signedUrl = await getSignedR2Url(asset.storageKey, 3600);

    res.json({
      success: true,
      url: signedUrl,
      expiresIn: 3600,
      fileName: asset.fileName,
      contentType: asset.contentType,
    });
  } catch (error) {
    console.error('Signed download error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate download link' });
  }
});

// ─────────────────────────────────────────────────────────────
// Check if current user can still buy this Drop
// ─────────────────────────────────────────────────────────────
router.get('/:id/can-purchase', authenticateToken, async (req, res) => {
  try {
    const drop = await req.prisma.drop.findUnique({ where: { id: req.params.id } });
    if (!drop) {
      return res.status(404).json({ success: false, message: 'Drop not found' });
    }

    if (drop.creatorId === req.user.userId) {
      return res.json({ success: true, canPurchase: false, reason: 'own_drop' });
    }

    const already = await hasEntitlement(req.prisma, req.user.userId, drop.id);
    if (already) {
      return res.json({ success: true, canPurchase: false, reason: 'already_owned' });
    }

    if (!isDropOnSale(drop)) {
      return res.json({ success: true, canPurchase: false, reason: 'not_on_sale' });
    }

    res.json({
      success: true,
      canPurchase: true,
      price: drop.price,
      currency: drop.currency,
    });
  } catch (error) {
    console.error('Can-purchase check error:', error);
    res.status(500).json({ success: false, message: 'Check failed' });
  }
});

module.exports = router;
