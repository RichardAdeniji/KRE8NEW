const express = require('express');
const router = express.Router();
const multer = require('multer');
const { randomUUID } = require('crypto');
const { authenticateToken, requireDropsAccess } = require('../middleware/auth');
const { uploadToR2, getSignedR2Url } = require('../services/storage');
const {
  createDrop,
  updateDrop,
  publishDrop,
  closeDrop,
  deleteDrop,
  getDropByIdOrSlug,
  listPublicDrops,
  listCreatorDrops,
  isDropOnSale,
  isFreePrice,
} = require('../services/dropService');
const {
  hasEntitlement,
  listBuyerEntitlements,
  claimFreeDrop,
} = require('../services/entitlementService');
const {
  initiateCheckout,
  handlePaystackWebhook,
  verifyAndFulfill,
} = require('../services/dropPaymentService');
const {
  getEarningsOverview,
  listCreatorSales,
  getSalesSummaryByDrop,
} = require('../services/creatorEarningsService');
const { isStreamOnlyAsset, mediaKind } = require('../utils/mediaKind');
const { getRankedFeed } = require('../services/recommendation/feedService');
const { recordInteraction } = require('../services/recommendation/interactionService');
const {
  isVideoContentType,
  generateThumbnail,
  generateThumbnailKey,
} = require('../services/thumbnailService');
const walletRoutes = require('./walletRoutes');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'image/', 'video/', 'audio/', 'application/pdf', 'application/zip',
      'application/x-zip-compressed', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ];
    const ok = allowed.some((p) => file.mimetype.startsWith(p) || file.mimetype === p);
    if (ok) cb(null, true);
    else cb(new Error('Unsupported file type'), false);
  },
});

router.use((req, res, next) => {
  if (req.path === '/webhooks/paystack' && req.method === 'POST') {
    return next();
  }
  authenticateToken(req, res, () => {
    requireDropsAccess(req, res, next);
  });
});

router.use(walletRoutes);

router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 12, 50);
    const { category, search } = req.query;
    // ranked=1 enables Creative Highlights personalized ordering
    if (req.query.ranked === '1' || req.query.ranked === 'true') {
      const user = await req.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: {
          id: true,
          primarySkill: true,
          secondarySkill: true,
        },
      });
      const excludeIds = String(req.query.exclude || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const result = await getRankedFeed(req.prisma, {
        user,
        page,
        limit,
        excludeIds,
      });
      return res.json(result);
    }
    const result = await listPublicDrops(req.prisma, { page, limit, category, search });
    res.json(result);
  } catch (error) {
    console.error('List public drops error:', error);
    res.status(500).json({ success: false, message: 'Failed to list drops' });
  }
});

/** POST /drops/interactions — track impression, watch, skip, hire, etc. */
router.post('/interactions', async (req, res) => {
  try {
    const {
      dropId,
      eventType,
      idempotencyKey,
      watchSeconds,
      contentDurationSeconds,
      metadata,
    } = req.body || {};
    const result = await recordInteraction(req.prisma, {
      userId: req.user.userId,
      dropId,
      eventType,
      idempotencyKey,
      watchSeconds,
      contentDurationSeconds,
      metadata,
    });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Interaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to record interaction' });
  }
});

/** POST /drops/:id/like — like */
router.post('/:id/like', async (req, res) => {
  try {
    const result = await recordInteraction(req.prisma, {
      userId: req.user.userId,
      dropId: req.params.id,
      eventType: 'like',
      idempotencyKey: req.body?.idempotencyKey,
    });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({ success: false, message: 'Failed to like' });
  }
});

/** DELETE /drops/:id/like — unlike */
router.delete('/:id/like', async (req, res) => {
  try {
    const result = await recordInteraction(req.prisma, {
      userId: req.user.userId,
      dropId: req.params.id,
      eventType: 'unlike',
      idempotencyKey: req.body?.idempotencyKey,
    });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Unlike error:', error);
    res.status(500).json({ success: false, message: 'Failed to unlike' });
  }
});

router.get('/library', async (req, res) => {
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

router.get('/mine', async (req, res) => {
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

router.get('/earnings', async (req, res) => {
  try {
    const result = await getEarningsOverview(req.prisma, req.user.userId);
    res.json(result);
  } catch (error) {
    console.error('Earnings overview error:', error);
    res.status(500).json({ success: false, message: 'Failed to load earnings' });
  }
});

router.get('/sales', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const { dropId } = req.query;
    const result = await listCreatorSales(req.prisma, req.user.userId, { page, limit, dropId });
    res.json(result);
  } catch (error) {
    console.error('Sales list error:', error);
    res.status(500).json({ success: false, message: 'Failed to load sales' });
  }
});

router.get('/sales/summary', async (req, res) => {
  try {
    const result = await getSalesSummaryByDrop(req.prisma, req.user.userId);
    res.json(result);
  } catch (error) {
    console.error('Sales summary error:', error);
    res.status(500).json({ success: false, message: 'Failed to load sales summary' });
  }
});

router.post('/webhooks/paystack', async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);
    const result = await handlePaystackWebhook(req.prisma, {
      rawBody,
      signatureHeader: signature,
      parsedBody: req.body,
    });
    if (!result.success && result.status === 401) {
      return res.status(401).json({ success: false, message: 'Invalid signature' });
    }
    res.status(200).json({
      success: result.success,
      message: result.message || (result.success ? 'OK' : result.error),
    });
  } catch (error) {
    console.error('Paystack webhook error:', error);
    res.status(200).json({ success: false, message: 'Webhook handler error' });
  }
});

router.get('/purchases/verify/:reference', async (req, res) => {
  try {
    const { reference } = req.params;
    if (!reference) {
      return res.status(400).json({ success: false, message: 'Reference required' });
    }
    const result = await verifyAndFulfill(req.prisma, reference);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json({
      success: true,
      alreadyProcessed: result.alreadyProcessed,
      purchase: result.purchase,
      message: result.alreadyProcessed
        ? 'Payment was already fulfilled'
        : 'Payment verified and access granted',
    });
  } catch (error) {
    console.error('Verify purchase error:', error);
    res.status(500).json({ success: false, message: 'Verification failed' });
  }
});

router.post('/:id/checkout', async (req, res) => {
  try {
    const dropId = req.params.id;
    const buyerId = req.user.userId;
    const buyer = await req.prisma.user.findUnique({
      where: { id: buyerId },
      select: { email: true },
    });
    if (!buyer?.email) {
      return res.status(400).json({
        success: false,
        message: 'A valid email on your account is required to checkout',
      });
    }
    // Commercial intent signal for ranking
    try {
      await recordInteraction(req.prisma, {
        userId: buyerId,
        dropId,
        eventType: 'hire_click',
        idempotencyKey: `hire-${buyerId}-${dropId}-${Date.now()}`,
      });
    } catch (_) {
      /* non-fatal */
    }
    const result = await initiateCheckout(req.prisma, {
      dropId,
      buyerId,
      buyerEmail: buyer.email,
      callbackUrl: req.body.callbackUrl,
    });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ success: false, message: 'Failed to start checkout' });
  }
});

router.post('/:id/claim', async (req, res) => {
  try {
    const result = await claimFreeDrop(req.prisma, {
      dropId: req.params.id,
      buyerId: req.user.userId,
    });
    if (!result.success) {
      return res.status(result.status || 400).json({
        success: false,
        message: result.error || 'Claim failed',
      });
    }
    res.json({
      success: true,
      alreadyOwned: !!result.alreadyOwned,
      message: result.message,
      purchase: result.purchase,
      entitlement: result.entitlement,
    });
  } catch (error) {
    console.error('Claim free drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to claim Drop' });
  }
});

router.get('/:idOrSlug', async (req, res) => {
  try {
    const viewerId = req.user?.userId || null;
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

router.post('/', async (req, res) => {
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

router.put('/:id', async (req, res) => {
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

router.post('/:id/publish', async (req, res) => {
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

router.post('/:id/close', async (req, res) => {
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

router.delete('/:id', async (req, res) => {
  try {
    const result = await deleteDrop(req.prisma, req.params.id, req.user.userId);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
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
    console.error('Delete drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete drop' });
  }
});

router.post('/:id/assets', upload.single('file'), async (req, res) => {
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
    const publicUrl = await uploadToR2(req.file.buffer, storageKey, req.file.mimetype);

    // Generate thumbnail for video or image assets
    let thumbnailUrl = null;
    try {
      if (isVideoContentType(req.file.mimetype) || req.file.mimetype.startsWith('image/')) {
        const thumbnailBuffer = await generateThumbnail(req.file.buffer, req.file.mimetype);
        if (thumbnailBuffer) {
          const assetId = randomUUID();
          const thumbnailKey = generateThumbnailKey(dropId, assetId);
          thumbnailUrl = await uploadToR2(thumbnailBuffer, thumbnailKey, 'image/jpeg');
        }
      }
    } catch (thumbError) {
      console.error('Thumbnail generation failed (non-fatal):', thumbError);
      // Continue without thumbnail - frontend will handle fallback
    }

    const asset = await req.prisma.dropAsset.create({
      data: {
        dropId,
        storageKey,
        fileName: req.file.originalname,
        contentType: req.file.mimetype,
        fileSize: req.file.size,
        assetType,
        accessLevel: resolvedAccess,
        thumbnailUrl,
      },
    });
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
        url: resolvedAccess === 'private' ? undefined : publicUrl,
        streamOnly: isStreamOnlyAsset(asset),
        mediaKind: mediaKind(asset),
      },
    });
  } catch (error) {
    console.error('Upload drop asset error:', error);
    res.status(500).json({ success: false, message: error.message || 'Upload failed' });
  }
});

router.get('/:id/assets/:assetId/stream', async (req, res) => {
  try {
    const { id: dropId, assetId } = req.params;
    const userId = req.user.userId;
    const asset = await req.prisma.dropAsset.findFirst({
      where: { id: assetId, dropId },
      include: {
        drop: { select: { creatorId: true, price: true, status: true } },
      },
    });
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    const isOwner = asset.drop.creatorId === userId;
    const free = isFreePrice(asset.drop.price);
    const isPublicish = asset.accessLevel === 'public' || asset.accessLevel === 'preview';

    if (!isPublicish && !isOwner && !free) {
      const entitled = await hasEntitlement(req.prisma, userId, dropId);
      if (!entitled) {
        return res.status(403).json({
          success: false,
          message: 'Purchase required to play this content',
        });
      }
    }

    const signedUrl = await getSignedR2Url(asset.storageKey, 3600);
    res.json({
      success: true,
      url: signedUrl,
      expiresIn: 3600,
      fileName: asset.fileName,
      contentType: asset.contentType,
      mediaKind: mediaKind(asset),
      streamOnly: true,
      allowDownload: false,
      isFree: free,
    });
  } catch (error) {
    console.error('Stream URL error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate stream link' });
  }
});

router.get('/:id/assets/:assetId/download', async (req, res) => {
  try {
    const { id: dropId, assetId } = req.params;
    const userId = req.user.userId;
    const asset = await req.prisma.dropAsset.findFirst({
      where: { id: assetId, dropId },
      include: {
        drop: { select: { creatorId: true, price: true } },
      },
    });
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    const isOwner = asset.drop.creatorId === userId;
    const free = isFreePrice(asset.drop.price);
    const isPublicish = asset.accessLevel === 'public' || asset.accessLevel === 'preview';

    if (isStreamOnlyAsset(asset) && !isOwner) {
      return res.status(403).json({
        success: false,
        code: 'STREAM_ONLY',
        message:
          'Video and audio can only be played on KRE8 — downloads are not available. Use Watch / Listen in your Library.',
        streamPath: `/drops/${dropId}/assets/${assetId}/stream`,
      });
    }

    if (!isPublicish && !isOwner && !free) {
      const entitled = await hasEntitlement(req.prisma, userId, dropId);
      if (!entitled) {
        return res.status(403).json({
          success: false,
          message: 'Purchase required to access this content',
        });
      }
    }
    const signedUrl = await getSignedR2Url(asset.storageKey, 3600);
    res.json({
      success: true,
      url: signedUrl,
      expiresIn: 3600,
      fileName: asset.fileName,
      contentType: asset.contentType,
      streamOnly: false,
      allowDownload: true,
    });
  } catch (error) {
    console.error('Signed download error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate download link' });
  }
});

router.get('/:id/can-purchase', async (req, res) => {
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
    if (isFreePrice(drop.price)) {
      return res.json({
        success: true,
        canPurchase: true,
        isFree: true,
        reason: 'free_claim',
        price: 0,
        currency: drop.currency,
      });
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
