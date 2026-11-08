const express = require('express');
const { PrismaClient } = require('@prisma/client');
const router = express.Router();
const { sendToAllUsers, unsubscribeUser } = require('../services/emailService');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const prisma = new PrismaClient();

function unsubPage({ title, heading, body, email }) {
  const emailRow = email
    ? `<p style="margin:0 0 24px;"><span style="display:inline-block;background:#EFEBE3;color:#141414;font-weight:600;padding:8px 14px;border-radius:999px;">${email}</span></p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} — KRE8</title>
</head>
<body style="margin:0;padding:0;background:#EFEBE3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141414;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="min-height:100vh;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <div style="max-width:480px;width:100%;background:#ffffff;border-radius:24px;padding:40px 32px;text-align:center;">
          <p style="margin:0 0 20px;font-weight:800;letter-spacing:-0.03em;font-size:18px;">
            <span style="display:inline-block;width:10px;height:10px;background:#1F7A3A;border-radius:3px;margin-right:8px;vertical-align:middle;"></span>KRE8
          </p>
          <h1 style="margin:0 0 12px;font-size:24px;letter-spacing:-0.03em;">${heading}</h1>
          <p style="margin:0 0 20px;color:#5C5C5C;line-height:1.6;">${body}</p>
          ${emailRow}
          <a href="https://kre8.ng" style="display:inline-block;background:#1F7A3A;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px;">Return to KRE8</a>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function wantsJson(req) {
  if (String(req.query.format || '').toLowerCase() === 'json') return true;
  const accept = String(req.headers.accept || '');
  return accept.includes('application/json') && !accept.includes('text/html');
}

async function handleUnsubscribe(req, res) {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim() : '';
    const asJson = wantsJson(req);

    if (!email) {
      if (asJson) {
        return res.status(400).json({
          success: false,
          message: 'Use the unsubscribe link from the KRE8 email. The address has to be in the link.',
        });
      }
      return res.status(400).send(unsubPage({
        title: 'Unsubscribe',
        heading: 'Email missing',
        body: 'Use the unsubscribe link from the KRE8 email. The address has to be in the link.',
      }));
    }

    const result = await unsubscribeUser(email);

    if (!result.success) {
      if (asJson) {
        return res.status(404).json({
          success: false,
          message: `No KRE8 account matched ${email}. If that looks wrong, contact support.`,
        });
      }
      return res.status(404).send(unsubPage({
        title: 'Unsubscribe',
        heading: 'Account not found',
        body: `No KRE8 account matched ${email}. If that looks wrong, contact support.`,
        email,
      }));
    }

    if (asJson) {
      return res.json({
        success: true,
        message: 'Successfully unsubscribed from newsletter',
      });
    }

    res.send(unsubPage({
      title: 'Unsubscribed',
      heading: 'You are off the list.',
      body: 'You will not get KRE8 newsletters at this address. You can turn them back on from profile settings.',
      email,
    }));
  } catch (error) {
    console.error('Unsubscribe error:', error);
    if (wantsJson(req)) {
      return res.status(500).json({
        success: false,
        message: 'The unsubscribe request did not complete. Try the link again or contact support.',
      });
    }
    res.status(500).send(unsubPage({
      title: 'Unsubscribe',
      heading: 'Something broke',
      body: 'The unsubscribe request did not complete. Try the link again or contact support.',
    }));
  }
}

// Direct API host: /unsubscribe
router.get('/unsubscribe', handleUnsubscribe);
// Frontend buildApiUrl('/unsubscribe') → …/api/unsubscribe
router.get('/api/unsubscribe', handleUnsubscribe);

router.post('/api/admin/send-newsletter', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { subject, html, userType, previewText } = req.body;

    if (!subject || !html) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: subject and html'
      });
    }

    if (typeof subject !== 'string' || typeof html !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Invalid input types: subject and html must be strings'
      });
    }

    if (userType !== undefined && typeof userType !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Invalid input type: userType must be a string'
      });
    }

    console.log('Admin newsletter send request received');
    console.log('Subject:', subject);
    console.log('User type filter:', userType || 'all');
    console.log('Sent by admin:', req.user.id);

    const result = await sendToAllUsers(subject, html, userType, previewText);

    try {
      await prisma.newsletter.create({
        data: {
          subject: subject,
          content: html,
          sentBy: req.user.id,
          totalSent: result.success
        }
      });
      console.log('Newsletter saved to database');
    } catch (saveError) {
      console.error('Error saving newsletter to database:', saveError);
    }

    res.json({
      success: true,
      message: 'Newsletter send completed',
      ...result
    });
  } catch (error) {
    console.error('Admin send newsletter error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send newsletter',
      error: error.message
    });
  }
});

router.get('/api/admin/newsletters', authenticateToken, isAdmin, async (req, res) => {
  try {
    const newsletters = await prisma.newsletter.findMany({
      orderBy: { sentAt: 'desc' },
      include: {
        sender: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });

    res.json({ success: true, newsletters });
  } catch (error) {
    console.error('Error fetching newsletters:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch newsletters',
      error: error.message
    });
  }
});

module.exports = router;
