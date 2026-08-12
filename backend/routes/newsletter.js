const express = require('express');
const router = express.Router();
const { sendToAllUsers, unsubscribeUser } = require('../services/emailService');

// Admin secret for protecting the admin route
const ADMIN_SECRET = process.env.ADMIN_SECRET;

/**
 * GET /unsubscribe
 * Public route to unsubscribe from newsletter
 * Query params: email
 */
router.get('/unsubscribe', async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Unsubscribe Error - KRE8</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 0;
              padding: 20px;
            }
            .container {
              background: white;
              border-radius: 12px;
              padding: 40px;
              max-width: 500px;
              text-align: center;
              box-shadow: 0 10px 40px rgba(0,0,0,0.1);
            }
            h1 {
              color: #1f2937;
              margin: 0 0 20px 0;
              font-size: 24px;
            }
            p {
              color: #6b7280;
              margin: 0 0 30px 0;
              line-height: 1.6;
            }
            .error {
              color: #ef4444;
            }
            .btn {
              display: inline-block;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 12px 30px;
              border-radius: 8px;
              text-decoration: none;
              font-weight: 600;
              transition: transform 0.2s;
            }
            .btn:hover {
              transform: translateY(-2px);
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1 class="error">Error</h1>
            <p>Email address is required to unsubscribe. Please check the unsubscribe link in your email.</p>
            <a href="https://kre8.ng" class="btn">Return to KRE8</a>
          </div>
        </body>
        </html>
      `);
    }

    const result = await unsubscribeUser(email);

    if (!result.success) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Unsubscribe Error - KRE8</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 0;
              padding: 20px;
            }
            .container {
              background: white;
              border-radius: 12px;
              padding: 40px;
              max-width: 500px;
              text-align: center;
              box-shadow: 0 10px 40px rgba(0,0,0,0.1);
            }
            h1 {
              color: #1f2937;
              margin: 0 0 20px 0;
              font-size: 24px;
            }
            p {
              color: #6b7280;
              margin: 0 0 30px 0;
              line-height: 1.6;
            }
            .error {
              color: #ef4444;
            }
            .btn {
              display: inline-block;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 12px 30px;
              border-radius: 8px;
              text-decoration: none;
              font-weight: 600;
              transition: transform 0.2s;
            }
            .btn:hover {
              transform: translateY(-2px);
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1 class="error">User Not Found</h1>
            <p>We couldn't find an account with email: ${email}. Please contact support if you believe this is an error.</p>
            <a href="https://kre8.ng" class="btn">Return to KRE8</a>
          </div>
        </body>
        </html>
      `);
    }

    // Return success HTML page
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Successfully Unsubscribed - KRE8</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0;
            padding: 20px;
          }
          .container {
            background: white;
            border-radius: 12px;
            padding: 40px;
            max-width: 500px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
          }
          .icon {
            width: 80px;
            height: 80px;
            background: #10b981;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px auto;
          }
          .icon svg {
            width: 40px;
            height: 40px;
            color: white;
          }
          h1 {
            color: #1f2937;
            margin: 0 0 20px 0;
            font-size: 24px;
          }
          p {
            color: #6b7280;
            margin: 0 0 30px 0;
            line-height: 1.6;
          }
          .email {
            color: #1f2937;
            font-weight: 600;
            background: #f3f4f6;
            padding: 8px 16px;
            border-radius: 6px;
            display: inline-block;
            margin: 10px 0;
          }
          .btn {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            border-radius: 8px;
            text-decoration: none;
            font-weight: 600;
            transition: transform 0.2s;
          }
          .btn:hover {
            transform: translateY(-2px);
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h1>Successfully Unsubscribed</h1>
          <p>You have been successfully unsubscribed from KRE8 newsletters.</p>
          <p class="email">${email}</p>
          <p>We're sorry to see you go. You can always resubscribe by updating your profile settings.</p>
          <a href="https://kre8.ng" class="btn">Return to KRE8</a>
        </div>
      </body>
      </html>
    `);
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Unsubscribe Error - KRE8</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0;
            padding: 20px;
          }
          .container {
            background: white;
            border-radius: 12px;
            padding: 40px;
            max-width: 500px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
          }
          h1 {
            color: #1f2937;
            margin: 0 0 20px 0;
            font-size: 24px;
          }
          p {
            color: #6b7280;
            margin: 0 0 30px 0;
            line-height: 1.6;
          }
          .error {
            color: #ef4444;
          }
          .btn {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            border-radius: 8px;
            text-decoration: none;
            font-weight: 600;
            transition: transform 0.2s;
          }
          .btn:hover {
            transform: translateY(-2px);
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1 class="error">Error</h1>
          <p>An error occurred while processing your unsubscribe request. Please try again or contact support.</p>
          <a href="https://kre8.ng" class="btn">Return to KRE8</a>
        </div>
      </body>
      </html>
    `);
  }
});

/**
 * POST /api/admin/send-newsletter
 * Admin route to send newsletter to all subscribed users
 * Protected by x-admin-secret header
 * Body: { subject, html, userType }
 */
router.post('/api/admin/send-newsletter', async (req, res) => {
  try {
    // Verify admin secret
    const adminSecret = req.headers['x-admin-secret'];
    if (!ADMIN_SECRET || adminSecret !== ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Invalid or missing admin secret'
      });
    }

    const { subject, html, userType } = req.body;

    // Validate input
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

    // Send newsletter with optional userType filter
    const result = await sendToAllUsers(subject, html, userType);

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

module.exports = router;
