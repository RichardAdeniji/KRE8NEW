const express = require('express');
const router = express.Router();
const { sendContactFormEmail } = require('../services/emailService');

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

    const result = await sendContactFormEmail({ name, email, message });
    if (!result.success) {
      return res.status(502).json({
        success: false,
        message: result.error || 'Could not send message. Try again shortly.'
      });
    }

    return res.json({ success: true, message: 'Message sent. We will get back to you soon.' });
  } catch (error) {
    console.error('Contact form error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
});

module.exports = router;
