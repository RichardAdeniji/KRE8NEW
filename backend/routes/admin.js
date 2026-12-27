const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const { reconcilePaystackVsKre8 } = require('../services/financeReconciliationService');
const {
  sendToAllUsers,
  NEWSLETTER_AUDIENCES,
} = require('../services/emailService');
const { identityFromStaffUser, formatFrom } = require('../services/emailSenderIdentities');
const {
  getPayoutDashboard,
  retryFailedPayout,
  adminPayoutCreator,
} = require('../services/adminPayoutService');
const {
  getBackfillStats,
  backfillBatch,
  syncStreamStatuses,
} = require('../services/streamBackfillService');
const {
  countCommerce,
  resetCommerce,
  CONFIRM_PHRASE,
} = require('../services/commerceResetService');
const prisma = new PrismaClient();

const ALLOWED_AUDIENCES = Array.isArray(NEWSLETTER_AUDIENCES)
  ? NEWSLETTER_AUDIENCES
  : ['all', 'creative', 'staff', 'test'];

const requireAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    const role = String(user?.role || '').toLowerCase();
    const userType = String(user?.userType || '').toLowerCase();
    const isAdminUser =
      ['admin', 'super_admin'].includes(role) || ['admin', 'super_admin'].includes(userType);
    if (!isAdminUser) {
      return res.status(403).json({ success: false, message: 'Admin privileges required' });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const requireSuperAdmin = async (req, res, next) => {
  try {
    const user = req.user;
    const role = String(user?.role || '').toLowerCase();
    const userType = String(user?.userType || '').toLowerCase();
    const isSuper =
      role === 'super_admin' || userType === 'super_admin';
    if (!isSuper) {
      return res.status(403).json({
        success: false,
        message: 'Super admin privileges required for commerce reset',
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

router.use(authenticateToken, requireAdmin);

router.use(require('./adminDropSales'));
router.use(require('./adminDrops'));
router.use(require('./adminDashboard'));

router.get('/finance/reconciliation', async (req, res) => {
  try {
    const report = await reconcilePaystackVsKre8(prisma);
    if (!report.success) {
      return res.status(502).json(report);
    }
    res.json(report);
  } catch (error) {
    console.error('Admin finance reconciliation error:', error);
    res.status(500).json({ success: false, message: 'Failed to run reconciliation' });
  }
});

router.get('/payouts', async (req, res) => {
  try {
    const data = await getPayoutDashboard(prisma);
    res.json({ success: true, ...data });
  } catch (error) {
    console.error('Admin payouts error:', error);
    res.status(500).json({ success: false, message: 'Failed to load payouts' });
  }
});

router.post('/payouts/:payoutId/retry', async (req, res) => {
  try {
    const adminId = req.user.userId;
    const result = await retryFailedPayout(prisma, req.params.payoutId, { adminId });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Admin payout retry error:', error);
    res.status(500).json({ success: false, message: 'Failed to retry payout' });
  }
});

router.post('/payouts/creator/:creatorId', async (req, res) => {
  try {
    const adminId = req.user.userId;
    const result = await adminPayoutCreator(prisma, req.params.creatorId, { adminId });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Admin creator payout error:', error);
    res.status(500).json({ success: false, message: 'Failed to pay creator' });
  }
});

router.get('/stream/backfill-status', async (req, res) => {
  try {
    const stats = await getBackfillStats(prisma);
    res.json({ success: true, ...stats });
  } catch (error) {
    console.error('Stream backfill status error:', error);
    res.status(500).json({ success: false, message: 'Failed to load stream backfill status' });
  }
});

router.post('/stream/backfill', async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.body?.limit, 10) || 25));
    const dryRun = !!req.body?.dryRun;
    const delayMs = Math.min(5000, Math.max(0, parseInt(req.body?.delayMs, 10) || 0));
    const result = await backfillBatch(prisma, { limit, dryRun, delayMs });
    res.json(result);
  } catch (error) {
    console.error('Stream backfill error:', error);
    res.status(500).json({ success: false, message: 'Backfill failed', error: error.message });
  }
});

router.post('/stream/sync-status', async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.body?.limit, 10) || 50));
    const result = await syncStreamStatuses(prisma, { limit });
    res.json(result);
  } catch (error) {
    console.error('Stream sync status error:', error);
    res.status(500).json({ success: false, message: 'Sync failed' });
  }
});

router.get('/commerce/reset-preview', async (req, res) => {
  try {
    const before = await countCommerce(prisma);
    res.json({ success: true, before, confirmPhrase: CONFIRM_PHRASE });
  } catch (error) {
    console.error('Commerce reset preview error:', error);
    res.status(500).json({ success: false, message: 'Failed to preview commerce reset' });
  }
});

router.post('/commerce/reset', requireSuperAdmin, async (req, res) => {
  try {
    const confirm = String(req.body?.confirm || '');
    const dryRun = !!req.body?.dryRun;
    const clearPayoutHistory = req.body?.clearPayoutHistory !== false;
    if (confirm !== CONFIRM_PHRASE) {
      return res.status(400).json({
        success: false,
        message: `Type ${CONFIRM_PHRASE} to confirm`,
      });
    }
    const result = await resetCommerce(prisma, {
      dryRun,
      clearPayoutHistory,
      adminId: req.user.userId,
    });
    res.json(result);
  } catch (error) {
    console.error('Commerce reset error:', error);
    res.status(500).json({ success: false, message: 'Commerce reset failed', error: error.message });
  }
});

// Physical framed-print orders (delivery addresses for fulfilment)
router.get('/physical-orders', async (req, res) => {
  try {
    if (!prisma.physicalOrder) {
      return res.json({ success: true, orders: [], message: 'Physical orders not available yet' });
    }
    const take = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const status = req.query.status && req.query.status !== 'all' ? String(req.query.status) : null;
    const where = status ? { status } : {};
    const orders = await prisma.physicalOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        drop: { select: { id: true, title: true, slug: true, physicalPrice: true } },
        buyer: { select: { id: true, fullName: true, email: true, username: true, phone: true } },
      },
    });
    const shaped = orders.map((o) => {
      let address = null;
      try {
        address = o.addressSnapshot ? JSON.parse(o.addressSnapshot) : null;
      } catch (e) {
        address = o.addressSnapshot;
      }
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        totalKobo: o.totalKobo,
        artworkAmountKobo: o.artworkAmountKobo,
        shippingFeeKobo: o.shippingFeeKobo,
        sizeCode: o.sizeCode,
        createdAt: o.createdAt,
        paidAt: o.paidAt,
        drop: o.drop,
        buyer: o.buyer,
        address,
      };
    });
    res.json({ success: true, orders: shaped });
  } catch (e) {
    console.error('physical-orders', e);
    res.status(500).json({ success: false, message: e.message || 'Failed to load physical orders' });
  }
});

async function handleSendNewsletter(req, res) {
  try {
    const { subject, content, audience: rawAudience } = req.body || {};
    if (!subject || !content) {
      return res.status(400).json({ success: false, message: 'Subject and content are required' });
    }
    const audience = ALLOWED_AUDIENCES.includes(rawAudience) ? rawAudience : 'all';

    let staffUser = null;
    try {
      staffUser = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { id: true, fullName: true, email: true, role: true, userType: true },
      });
    } catch (e) {}

    const previewIdentity = identityFromStaffUser(staffUser || req.user);
    const result = await sendToAllUsers({
      subject,
      html: content,
      audience,
      identity: previewIdentity,
    });

    try {
      await prisma.newsletter.create({
        data: {
          subject: String(subject),
          content: String(content),
          totalSent: Number(result.sent) || 0,
          senderId: req.user.userId,
        },
      });
    } catch (saveError) {
      console.error('Error saving newsletter to database:', saveError.message || saveError);
    }

    const audienceLabel =
      audience === 'test'
        ? 'test (super admins only)'
        : audience === 'staff'
          ? 'staff'
          : audience === 'creative'
            ? 'creatives'
            : 'all subscribers';

    const sent = Number(result.sent) || 0;
    const total = Number(result.total) || 0;
    const failed = Number(result.failed) || 0;
    const errors = Array.isArray(result.errors) ? result.errors : [];

    if (total === 0 && errors.length > 0) {
      return res.status(502).json({
        success: false,
        message: typeof errors[0] === 'string' ? errors[0] : errors[0]?.error || 'Send failed',
        audience,
        sent,
        failed,
        total,
        errors,
        from: result.from || formatFrom(previewIdentity),
      });
    }

    return res.json({
      success: true,
      message:
        total === 0
          ? `No recipients matched "${audienceLabel}"`
          : `Newsletter send completed · ${sent}/${total} to ${audienceLabel}` +
            (failed ? ` (${failed} failed)` : ''),
      audience,
      sent,
      failed,
      total,
      errors,
      from: result.from || formatFrom(previewIdentity),
    });
  } catch (error) {
    console.error('Admin send newsletter error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send newsletter',
      error: error.message,
    });
  }
}

async function handleNewsletterHistory(req, res) {
  try {
    const newsletters = await prisma.newsletter.findMany({
      orderBy: { sentAt: 'desc' },
      include: {
        sender: { select: { id: true, fullName: true, email: true } },
      },
    });

    res.json({
      success: true,
      newsletters,
      history: newsletters.map((n) => ({
        id: n.id,
        subject: n.subject,
        createdAt: n.sentAt,
        recipientCount: n.totalSent,
        sender: n.sender,
      })),
    });
  } catch (error) {
    console.error('Error fetching newsletters:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch newsletters',
      error: error.message,
    });
  }
}

router.post('/newsletter/send', handleSendNewsletter);
router.get('/newsletter/history', handleNewsletterHistory);
router.post('/send-newsletter', handleSendNewsletter);
router.get('/newsletters', handleNewsletterHistory);

module.exports = router;
