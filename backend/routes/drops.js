const express = require('express');
const router = express.Router();
const multer = require('multer');
const { randomUUID } = require('crypto');
const { authenticateToken, requireDropsAccess } = require('../middleware/auth');
const { uploadToR2, getSignedR2Url } = require('../services/storage');
const {
  createDrop, updateDrop, publishDrop, closeDrop, deleteDrop,
  getDropByIdOrSlug, listPublicDrops, listCreatorDrops, isDropOnSale, isFreePrice,
} = require('../services/dropService');
const { hasEntitlement, listBuyerEntitlements, claimFreeDrop } = require('../services/entitlementService');
const { initiateCheckout, handlePaystackWebhook, verifyAndFulfill } = require('../services/dropPaymentService');
const { getEarningsOverview, listCreatorSales, getSalesSummaryByDrop } = require('../services/creatorEarningsService');
const { isStreamOnlyAsset, mediaKind } = require('../utils/mediaKind');
const { getRankedFeed } = require('../services/recommendation/feedService');
const { recordInteraction } = require('../services/recommendation/interactionService');
const { isVideoContentType, generateThumbnail, generateThumbnailKey } = require('../services/thumbnailService');
const {
  isStreamConfigured,
  enqueueFromR2Key,
  getSignedPlayback,
  parseWebhookPayload,
  verifyWebhookSecret,
} = require('../services/cloudflareStream');
const walletRoutes = require('./walletRoutes');

/** Keep in sync with frontend MAX_UPLOAD_MB (DropUploadProgress) */
const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/', 'video/', 'audio/', 'application/pdf', 'application/zip',
      'application/x-zip-compressed', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
    const ok = allowed.some((p) => file.mimetype.startsWith(p) || file.mimetype === p);
    if (ok) cb(null, true); else cb(new Error('Unsupported file type'), false);
  },
});

function isBuyerAuthRoute(req) {
  const p = req.path || '';
  const m = req.method;
  if (m === 'POST' && p === '/webhooks/paystack') return true;
  if (m === 'POST' && p === '/webhooks/cloudflare-stream') return true;
  if (m === 'GET' && p.startsWith('/purchases/verify/')) return true;
  if (m === 'GET' && p === '/library') return true;
  if (m === 'POST' && /\/[^/]+\/checkout$/.test(p)) return true;
  if (m === 'POST' && /\/[^/]+\/claim$/.test(p)) return true;
  if (m === 'GET' && /\/[^/]+\/can-purchase$/.test(p)) return true;
  if (m === 'GET' && /\/[^/]+\/assets\/[^/]+\/(stream|download)$/.test(p)) return true;
  if (m === 'GET' && (p === '/' || /^\/[^/]+$/.test(p))) return true;
  if (m === 'POST' && p === '/interactions') return true;
  if ((m === 'POST' || m === 'DELETE') && /\/[^/]+\/like$/.test(p)) return true;
  return false;
}

router.use((req, res, next) => {
  if (req.path === '/webhooks/paystack' && req.method === 'POST') return next();
  if (req.path === '/webhooks/cloudflare-stream' && req.method === 'POST') return next();
  authenticateToken(req, res, () => {
    if (isBuyerAuthRoute(req)) return next();
    requireDropsAccess(req, res, next);
  });
});

router.use(walletRoutes);

// Digital downloads for entitled buyers / owners / free drops (register before any download stub)
const { attachDropAssetDownload } = require('./dropAssetDownload');
attachDropAssetDownload(router);

router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 12, 50);
    const { category, search, creatorId } = req.query;
    if ((req.query.ranked === '1' || req.query.ranked === 'true') && !creatorId) {
      const user = await req.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { id: true, primarySkill: true, secondarySkill: true },
      });
      const excludeIds = String(req.query.exclude || '').split(',').map((s) => s.trim()).filter(Boolean);
      return res.json(await getRankedFeed(req.prisma, { user, page, limit, excludeIds }));
    }
    res.json(await listPublicDrops(req.prisma, {
      page, limit, category, search, creatorId: creatorId || undefined, viewerId: req.user.userId,
    }));
  } catch (error) {
    console.error('List public drops error:', error);
    res.status(500).json({ success: false, message: 'Failed to list drops' });
  }
});

router.post('/interactions', async (req, res) => {
  try {
    const { dropId, eventType, idempotencyKey, watchSeconds, contentDurationSeconds, metadata } = req.body || {};
    const result = await recordInteraction(req.prisma, {
      userId: req.user.userId, dropId, eventType, idempotencyKey, watchSeconds, contentDurationSeconds, metadata,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (error) {
    console.error('Interaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to record interaction' });
  }
});

router.post('/:id/like', async (req, res) => {
  try {
    const result = await recordInteraction(req.prisma, {
      userId: req.user.userId, dropId: req.params.id, eventType: 'like', idempotencyKey: req.body?.idempotencyKey,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({ success: false, message: 'Failed to like' });
  }
});

router.delete('/:id/like', async (req, res) => {
  try {
    const result = await recordInteraction(req.prisma, {
      userId: req.user.userId, dropId: req.params.id, eventType: 'unlike', idempotencyKey: req.body?.idempotencyKey,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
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
    res.json(await listCreatorDrops(req.prisma, req.user.userId, { page, limit, status: req.query.status }));
  } catch (error) {
    console.error('List creator drops error:', error);
    res.status(500).json({ success: false, message: 'Failed to list your drops' });
  }
});

router.get('/earnings', async (req, res) => {
  try { res.json(await getEarningsOverview(req.prisma, req.user.userId)); }
  catch (error) { console.error('Earnings overview error:', error); res.status(500).json({ success: false, message: 'Failed to load earnings' }); }
});

router.get('/sales', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    res.json(await listCreatorSales(req.prisma, req.user.userId, { page, limit, dropId: req.query.dropId }));
  } catch (error) { console.error('Sales list error:', error); res.status(500).json({ success: false, message: 'Failed to load sales' }); }
});

router.get('/sales/summary', async (req, res) => {
  try { res.json(await getSalesSummaryByDrop(req.prisma, req.user.userId)); }
  catch (error) { console.error('Sales summary error:', error); res.status(500).json({ success: false, message: 'Failed to load sales summary' }); }
});

router.post('/webhooks/paystack', async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);
    const result = await handlePaystackWebhook(req.prisma, { rawBody, signatureHeader: signature, parsedBody: req.body });
    if (!result.success && result.status === 401) return res.status(401).json({ success: false, message: 'Invalid signature' });
    res.status(200).json({ success: result.success, message: result.message || (result.success ? 'OK' : result.error) });
  } catch (error) {
    console.error('Paystack webhook error:', error);
    res.status(200).json({ success: false, message: 'Webhook handler error' });
  }
});

router.post('/webhooks/cloudflare-stream', async (req, res) => {
  try {
    if (!verifyWebhookSecret(req)) {
      return res.status(401).json({ success: false, message: 'Invalid webhook auth' });
    }
    const parsed = parseWebhookPayload(req.body);
    if (!parsed || !parsed.uid) {
      return res.status(200).json({ success: true, message: 'ignored' });
    }
    const asset = await req.prisma.dropAsset.findFirst({ where: { streamUid: parsed.uid } });
    if (!asset) {
      return res.status(200).json({ success: true, message: 'unknown uid' });
    }
    const data = {
      streamStatus: parsed.ready ? 'ready' : parsed.state || 'processing',
      ...(parsed.thumbnail ? { streamThumbnail: parsed.thumbnail } : {}),
      ...(parsed.ready ? { streamReadyAt: new Date() } : {}),
    };
    await req.prisma.dropAsset.update({ where: { id: asset.id }, data });
    if (parsed.ready && parsed.thumbnail && !asset.thumbnailUrl) {
      try {
        await req.prisma.dropAsset.update({
          where: { id: asset.id },
          data: { thumbnailUrl: parsed.thumbnail },
        });
      } catch (_) {}
    }
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Stream webhook error:', error);
    res.status(200).json({ success: false, message: 'handler error' });
  }
});

router.get('/purchases/verify/:reference', async (req, res) => {
  try {
    const { reference } = req.params;
    if (!reference) return res.status(400).json({ success: false, message: 'Reference required' });
    const result = await verifyAndFulfill(req.prisma, reference);
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json({
      success: true, alreadyProcessed: result.alreadyProcessed, purchase: result.purchase,
      message: result.alreadyProcessed ? 'Payment was already fulfilled' : 'Payment verified and access granted',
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
    const buyer = await req.prisma.user.findUnique({ where: { id: buyerId }, select: { email: true } });
    if (!buyer?.email) {
      return res.status(400).json({ success: false, message: 'A valid email on your account is required to checkout' });
    }
    try {
      await recordInteraction(req.prisma, {
        userId: buyerId, dropId, eventType: 'hire_click',
        idempotencyKey: `hire-${buyerId}-${dropId}-${Date.now()}`,
      });
    } catch (_) {}
    const result = await initiateCheckout(req.prisma, {
      dropId, buyerId, buyerEmail: buyer.email, callbackUrl: req.body.callbackUrl,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ success: false, message: 'Failed to start checkout' });
  }
});

router.post('/:id/claim', async (req, res) => {
  try {
    const result = await claimFreeDrop(req.prisma, { dropId: req.params.id, buyerId: req.user.userId });
    if (!result.success) return res.status(result.status || 400).json({ success: false, message: result.error || 'Claim failed' });
    res.json({ success: true, alreadyOwned: !!result.alreadyOwned, message: result.message, purchase: result.purchase, entitlement: result.entitlement });
  } catch (error) {
    console.error('Claim free drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to claim Drop' });
  }
});

router.get('/:id/can-purchase', async (req, res) => {
  try {
    const drop = await req.prisma.drop.findUnique({ where: { id: req.params.id } });
    if (!drop) return res.status(404).json({ success: false, message: 'Drop not found' });
    if (drop.creatorId === req.user.userId) return res.json({ success: true, canPurchase: false, reason: 'own_drop' });
    const already = await hasEntitlement(req.prisma, req.user.userId, drop.id);
    if (already) return res.json({ success: true, canPurchase: false, reason: 'already_owned' });
    if (!isDropOnSale(drop)) return res.json({ success: true, canPurchase: false, reason: 'not_on_sale' });
    if (isFreePrice(drop.price)) return res.json({ success: true, canPurchase: true, isFree: true, reason: 'free_claim', price: 0, currency: drop.currency });
    res.json({ success: true, canPurchase: true, price: drop.price, currency: drop.currency });
  } catch (error) {
    console.error('Can-purchase check error:', error);
    res.status(500).json({ success: false, message: 'Check failed' });
  }
});

router.get('/:idOrSlug', async (req, res) => {
  try {
    const result = await getDropByIdOrSlug(req.prisma, req.params.idOrSlug, { viewerId: req.user?.userId || null });
    if (!result.success) return res.status(result.status || 404).json(result);
    res.json(result);
  } catch (error) {
    console.error('Get drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch drop' });
  }
});

router.post('/', async (req, res) => {
  try {
    const result = await createDrop(req.prisma, req.user.userId, req.body);
    if (!result.success) return res.status(400).json(result);
    res.status(201).json(result);
  } catch (error) {
    console.error('Create drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to create drop' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const result = await updateDrop(req.prisma, req.params.id, req.user.userId, req.body);
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (error) {
    console.error('Update drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to update drop' });
  }
});

router.post('/:id/publish', async (req, res) => {
  try {
    const result = await publishDrop(req.prisma, req.params.id, req.user.userId);
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (error) {
    console.error('Publish drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to publish drop' });
  }
});

router.post('/:id/close', async (req, res) => {
  try {
    const result = await closeDrop(req.prisma, req.params.id, req.user.userId, req.body?.reason);
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (error) {
    console.error('Close drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to close drop' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const result = await deleteDrop(req.prisma, req.params.id, req.user.userId);
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json({
      success: true, mode: result.mode,
      message: result.mode === 'soft' ? 'Drop removed from public view. Existing buyers keep access.' : 'Drop deleted permanently.',
    });
  } catch (error) {
    console.error('Delete drop error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete drop' });
  }
});

module.exports = router;
