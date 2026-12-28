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

// Digital downloads for entitled buyers / owners / free drops (must register before any later download stub)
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
