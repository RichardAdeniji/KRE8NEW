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
router.use(require('./adminDashboard'));

router.get('/finance/reconciliation', async (req, res) => {
  try {
    const report = await reconcilePaystackVsKre8(prisma);
    if (!report.success) {
      return res.status(502).json(report);
    }
    res.json(report);
  } catch (error) {
    console.error('Finance reconciliation error:', error);
    res.status(500).json({ success: false, message: 'Reconciliation failed' });
  }
});

router.get('/payouts', async (req, res) => {
  try {
    const data = await getPayoutDashboard(prisma);
    res.json(data);
  } catch (error) {
    console.error('Admin payouts dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to load payouts' });
  }
});

router.post('/payouts/:payoutId/retry', async (req, res) => {
  try {
    const adminId = req.user?.id || req.user?.userId;
    const result = await retryFailedPayout(prisma, req.params.payoutId, { adminId });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Admin payout retry error:', error);
    res.status(500).json({ success: false, message: 'Retry failed' });
  }
});

router.post('/payouts/creator/:creatorId', async (req, res) => {
  try {
    const adminId = req.user?.id || req.user?.userId;
    const result = await adminPayoutCreator(prisma, req.params.creatorId, { adminId });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Admin creator payout error:', error);
    res.status(500).json({ success: false, message: 'Payout failed' });
  }
});

router.get('/stream/backfill-status', async (req, res) => {
  try {
    const stats = await getBackfillStats(prisma);
    res.json(stats);
  } catch (error) {
    console.error('Stream backfill status error:', error);
    res.status(500).json({ success: false, message: 'Failed to load backfill status' });
  }
});

router.post('/stream/backfill', async (req, res) => {
  try {
    const limit = req.body?.limit ?? req.query?.limit;
    const dryRun = !!(req.body?.dryRun ?? req.query?.dryRun);
    const delayMs = req.body?.delayMs ?? req.query?.delayMs;
    const result = await backfillBatch(prisma, { limit, dryRun, delayMs });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Stream backfill error:', error);
    res.status(500).json({ success: false, message: 'Backfill failed', error: error.message });
  }
});

/** Poll Cloudflare for pending videos and mark ready when encoding finished */
router.post('/stream/sync-status', async (req, res) => {
  try {
    const limit = req.body?.limit ?? req.query?.limit;
    const result = await syncStreamStatuses(prisma, { limit });
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Stream sync-status error:', error);
    res.status(500).json({ success: false, message: 'Sync failed', error: error.message });
  }
});

/** Preview commerce row counts (admin) */
router.get('/commerce/reset-preview', async (req, res) => {
  try {
    const before = await countCommerce(prisma);
    res.json({
      success: true,
      before,
      confirmPhrase: CONFIRM_PHRASE,
      note: 'POST /api/admin/commerce/reset with { confirm, dryRun?, clearPayoutHistory? }. Super admin only for live wipe.',
    });
  } catch (error) {
    console.error('Commerce reset preview error:', error);
    res.status(500).json({ success: false, message: 'Preview failed', error: error.message });
  }
});

/**
 * Wipe all drops + purchase graph; zero balances; optionally clear payout history.
 * Super admin + confirm phrase required unless dryRun: true.
 */
router.post('/commerce/reset', requireSuperAdmin, async (req, res) => {
  try {
    const dryRun = !!(req.body?.dryRun ?? req.query?.dryRun);
    const confirm = req.body?.confirm ?? req.query?.confirm;
    const clearPayoutHistory =
      req.body?.clearPayoutHistory === undefined && req.query?.clearPayoutHistory === undefined
        ? true
        : !!(req.body?.clearPayoutHistory ?? req.query?.clearPayoutHistory);

    const adminId = req.user?.id || req.user?.userId;
    console.warn('[commerce-reset] request', {
      adminId,
      dryRun,
      clearPayoutHistory,
      at: new Date().toISOString(),
    });

    const result = await resetCommerce(prisma, {
      confirm,
      dryRun,
      clearPayoutHistory,
    });

    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    res.json(result);
  } catch (error) {
    console.error('Commerce reset error:', error);
    res.status(500).json({
      success: false,
      message: 'Commerce reset failed',
      error: error.message,
    });
  }
});

async function resolveStaffSenderProfile(req) {
  const senderId = req.user?.id || req.user?.userId || null;
  const jwtEmail = req.user?.email || null;
  const jwtName = req.user?.fullName || req.user?.name || null;
  const jwtUsername = req.user?.username || null;

  let row = null;
  if (senderId) {
    try {
      row = await prisma.user.findUnique({
        where: { id: String(senderId) },
        select: { id: true, fullName: true, username: true, email: true },
      });
    } catch (e) {
      console.warn('Staff sender profile lookup failed:', e.message);
    }
  }

  return {
    id: (row && row.id) || senderId,
    fullName: (row && row.fullName) || jwtName || null,
    username: (row && row.username) || jwtUsername || null,
    email: (row && row.email) || jwtEmail || null,
  };
}

async function handleSendNewsletter(req, res) {
  try {
    const { subject, html, userType, previewText } = req.body || {};

    if (!subject || !html) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: subject and html',
      });
    }
    if (typeof subject !== 'string' || typeof html !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Invalid input types: subject and html must be strings',
      });
    }

    const audience = String(userType || 'all').toLowerCase();
    if (!ALLOWED_AUDIENCES.includes(audience)) {
      return res.status(400).json({
        success: false,
        message: `Invalid audience. Use one of: ${ALLOWED_AUDIENCES.join(', ')}`,
      });
    }

    const senderProfile = await resolveStaffSenderProfile(req);
    const senderId = senderProfile.id || req.user?.id || req.user?.userId || null;
    const previewIdentity = identityFromStaffUser(senderProfile);
    console.log('Admin newsletter send:', {
      audience,
      subject,
      by: senderId,
      email: senderProfile.email,
      fullName: senderProfile.fullName,
      resolvedFrom: formatFrom(previewIdentity),
    });

    const result = await sendToAllUsers(subject, html, audience, previewText || '', {
      senderUser: senderProfile,
    });

    try {
      await prisma.newsletter.create({
        data: {
          subject,
          content: html,
          sentBy: senderId,
          totalSent: Number(result.sent) || 0,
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
