const express = require('express');
const { sendEmail } = require('../services/emailService');
const { createKRE8EmailTemplate, escapeHtml, infoCard } = require('../services/emailBrand');
const router = express.Router();

const CONTACT_TO = process.env.CONTACT_TO_EMAIL || 'use.kre8@gmail.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/contact', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim();
    const message = String(req.body?.message || '').trim();

    if (!name || !email || !message) {
      return res.status(400).json({ success: false, message: 'Please fill in all fields' });
    }
    if (name.length > 120) {
      return res.status(400).json({ success: false, message: 'Name is too long' });
    }
    if (!EMAIL_RE.test(email) || email.length > 200) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    }
    if (message.length < 8) {
      return res.status(400).json({ success: false, message: 'Message is too short' });
    }
    if (message.length > 4000) {
      return res.status(400).json({ success: false, message: 'Message is too long' });
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#238550;font-weight:700;">Contact form</p>
      <p style="margin:0 0 16px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;font-weight:800;color:#1A1A1A;font-family:'Inter Tight',Helvetica,Arial,sans-serif;">Message from ${safeName}</p>
      ${infoCard(`<strong>From:</strong> ${safeName}<br><strong>Email:</strong> ${safeEmail}`)}
      <div style="margin-top:8px;font-size:15px;line-height:1.6;color:#3D3D3D;">${safeMessage}</div>
      <p style="margin:16px 0 0;font-size:12px;color:#6B6B6B;">Reply to this email to respond to the sender.</p>
    `;

    const html = createKRE8EmailTemplate(content, '', {
      previewText: `Contact form: ${name.slice(0, 80)}`,
      title: 'KRE8 Contact',
    });

    const result = await sendEmail({
      to: CONTACT_TO,
      subject: `Contact form: ${name.slice(0, 80)}`,
      html,
      senderType: 'support',
      replyTo: email,
    });

    if (!result.success) {
      console.error('Resend contact error:', result.error);
      if (result.error === 'Email service not configured') {
        return res.status(503).json({ success: false, message: 'Email service is not configured' });
      }
      return res.status(502).json({
        success: false,
        message: 'Could not send message. Try again shortly.',
      });
    }

    return res.json({ success: true, message: 'Message sent. We will get back to you soon.' });
  } catch (error) {
    console.error('Contact form error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
});

module.exports = router;
