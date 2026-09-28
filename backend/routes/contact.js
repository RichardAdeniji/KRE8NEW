const express = require('express');
const { Resend } = require('resend');
const router = express.Router();

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM_EMAIL = 'KRE8 <newsletter@mail.kre8.ng>';
const CONTACT_TO = 'use.kre8@gmail.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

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

    if (!resend) {
      console.warn('RESEND_API_KEY not set, cannot send contact email');
      return res.status(503).json({ success: false, message: 'Email service is not configured' });
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: [CONTACT_TO],
      replyTo: email,
      subject: `Contact form: ${name.slice(0, 80)}`,
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#141414;line-height:1.6;">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#1F7A3A;font-weight:700;">KRE8 contact form</p>
          <p style="margin:0 0 16px;"><strong>From:</strong> ${safeName}<br><strong>Email:</strong> ${safeEmail}</p>
          <div style="background:#EFEBE3;border-radius:16px;padding:16px 18px;">${safeMessage}</div>
          <p style="margin:16px 0 0;font-size:12px;color:#8A8A8A;">Reply to this email to respond to the sender.</p>
        </div>
      `
    });

    if (result.error) {
      console.error('Resend contact error:', result.error);
      return res.status(502).json({ success: false, message: 'Could not send message. Try again shortly.' });
    }

    return res.json({ success: true, message: 'Message sent. We will get back to you soon.' });
  } catch (error) {
    console.error('Contact form error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
});

module.exports = router;
