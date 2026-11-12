const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const { reconcilePaystackVsKre8 } = require('../services/financeReconciliationService');
const {
  sendToAllUsers,
  NEWSLETTER_AUDIENCES,
} = require('../services/emailService');
const prisma = new PrismaClient();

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

router.use(authenticateToken, requireAdmin);

// Drop sales — most recent first regardless of status
router.use(require('./adminDropSales'));
router.use(require('./adminDashboard'));

/**
 * GET /api/admin/finance/reconciliation
 * Live Paystack NGN balance vs KRE8 creator liabilities and ledger totals.
 */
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

/**
 * Newsletter — mounted here so /api/admin/newsletter/* is always hit
 * (the standalone newsletter router is easy to miss behind the /api/admin mount).
 */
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
    if (!NEWSLETTER_AUDIENCES.includes(audience)) {
      return res.status(400).json({
        success: false,
        message: `Invalid audience. Use one of: ${NEWSLETTER_AUDIENCES.join(', ')}`,
      });
    }

    console.log('Admin newsletter send:', { audience, subject, by: req.user?.id });

    const result = await sendToAllUsers(subject, html, audience, previewText);

    try {
      await prisma.newsletter.create({
        data: {
          subject,
          content: html,
          sentBy: req.user.id,
          totalSent: result.success,
        },
      });
    } catch (saveError) {
      console.error('Error saving newsletter to database:', saveError);
    }

    const audienceLabel =
      audience === 'test'
        ? 'test (super admins only)'
        : audience === 'staff'
          ? 'staff'
          : audience === 'creative'
            ? 'creatives'
            : 'all subscribers';

    res.json({
      success: true,
      message: `Newsletter send completed · ${result.success}/${result.total} to ${audienceLabel}`,
      ...result,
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

// Dashboard uses these paths:
router.post('/newsletter/send', handleSendNewsletter);
router.get('/newsletter/history', handleNewsletterHistory);
// Legacy alias
router.post('/send-newsletter', handleSendNewsletter);
router.get('/newsletters', handleNewsletterHistory);

module.exports = router;
