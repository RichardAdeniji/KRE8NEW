const { sendSingleEmail } = require('./emailService');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function firstNameFrom(user) {
  const name = (user && user.fullName ? user.fullName : 'there').trim();
  return name.split(/\s+/)[0] || 'there';
}

async function sendAccountCreatedEmail(user) {
  if (!user || !user.email) {
    return { success: false, error: 'Missing user email' };
  }

  const firstName = escapeHtml(firstNameFrom(user));
  const username = user.username ? escapeHtml(user.username) : '';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to KRE8</title>
    </head>
    <body style="margin:0;padding:24px;background:#F4F1EC;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1C1C;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:2px solid #1C1C1C;box-shadow:4px 4px 0 rgba(36,132,79,0.15);">
        <div style="background:#24844F;padding:28px 24px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:26px;letter-spacing:-0.02em;">KRE8</h1>
          <p style="margin:8px 0 0;color:rgba(255,255,255,0.9);font-size:14px;">Create. Share. Get Paid.</p>
        </div>
        <div style="padding:28px 24px;">
          <p style="font-size:18px;font-weight:700;margin:0 0 16px;">Hi ${firstName},</p>
          <p style="line-height:1.65;color:#444;margin:0 0 16px;">
            Welcome to KRE8 — the place for Nigerian creators to turn music, videos, designs, lessons and other digital work into income.
          </p>
          <p style="line-height:1.65;color:#444;margin:0 0 16px;">
            Publish a <strong>Drop</strong> (free or paid), share it with your audience, and get paid directly when people unlock exclusive content.
          </p>
          ${username ? `<p style="line-height:1.65;color:#444;margin:0 0 16px;">Your profile: <strong>@${username}</strong></p>` : ''}
          <p style="line-height:1.65;color:#444;margin:0 0 8px;"><strong>Get started:</strong></p>
          <ul style="color:#444;line-height:1.7;padding-left:20px;margin:0 0 20px;">
            <li>Finish your profile so fans can find you</li>
            <li>Create your first Drop — set a price or keep it free</li>
            <li>Share the link and earn when people unlock your work</li>
            <li>Track sales and withdrawals in your Wallet</li>
          </ul>
          <p style="margin:28px 0 12px;">
            <a href="https://kre8.ng/choose-type" style="display:inline-block;background:#24844F;color:#ffffff;text-decoration:none;padding:14px 24px;border-radius:999px;font-weight:700;border:2px solid #1C1C1C;">Finish your profile</a>
          </p>
          <p style="margin:0 0 20px;">
            <a href="https://kre8.ng/home" style="color:#24844F;font-weight:600;text-decoration:none;">Explore the feed →</a>
          </p>
          <p style="line-height:1.6;color:#666;font-size:14px;margin:0;">If you did not create this account, you can ignore this email.</p>
        </div>
        <div style="background:#F4F1EC;padding:16px 24px;text-align:center;color:#6B6A66;font-size:12px;border-top:1px solid #E2DDD3;">
          <p style="margin:0 0 6px;">© 2026 KRE8 by MONARCHLTD. All rights reserved.</p>
          <p style="margin:0;"><a href="https://kre8.ng" style="color:#24844F;text-decoration:none;">kre8.ng</a></p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendSingleEmail(
    user.email,
    'Welcome to KRE8 — Create. Share. Get Paid.',
    html
  );
}

function sendAccountCreatedEmailSafe(user) {
  sendAccountCreatedEmail(user).catch((error) => {
    console.error('Account created email failed:', error.message || error);
  });
}

async function sendPasswordResetEmail(user, resetUrl) {
  if (!user || !user.email || !resetUrl) {
    return { success: false, error: 'Missing reset email data' };
  }

  const firstName = escapeHtml(firstNameFrom(user));
  const safeUrl = escapeHtml(resetUrl);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset your KRE8 password</title>
    </head>
    <body style="margin:0;padding:24px;background:#F4F1EC;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1C1C;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:2px solid #1C1C1C;box-shadow:4px 4px 0 rgba(36,132,79,0.15);">
        <div style="background:#24844F;padding:28px 24px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:26px;">KRE8</h1>
        </div>
        <div style="padding:28px 24px;">
          <p style="font-size:18px;font-weight:700;margin:0 0 16px;">Hi ${firstName},</p>
          <p style="line-height:1.65;color:#444;margin:0 0 16px;">We received a request to reset the password for your KRE8 account. Use the button below to choose a new password.</p>
          <p style="margin:28px 0;">
            <a href="${safeUrl}" style="display:inline-block;background:#24844F;color:#ffffff;text-decoration:none;padding:14px 24px;border-radius:999px;font-weight:700;border:2px solid #1C1C1C;">Reset password</a>
          </p>
          <p style="line-height:1.65;color:#444;margin:0 0 16px;">This link expires in 30 minutes and can be used once.</p>
          <p style="line-height:1.6;color:#666;font-size:14px;margin:0;">If you did not ask for this, you can ignore this email. Your password will stay the same.</p>
        </div>
        <div style="background:#F4F1EC;padding:16px 24px;text-align:center;color:#6B6A66;font-size:12px;border-top:1px solid #E2DDD3;">
          <p style="margin:0 0 6px;">© 2026 KRE8 by MONARCHLTD. All rights reserved.</p>
          <p style="margin:0;"><a href="https://kre8.ng" style="color:#24844F;text-decoration:none;">kre8.ng</a></p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendSingleEmail(user.email, 'Reset your KRE8 password', html);
}

function sendPasswordResetEmailSafe(user, resetUrl) {
  sendPasswordResetEmail(user, resetUrl).catch((error) => {
    console.error('Password reset email failed:', error.message || error);
  });
}

module.exports = {
  sendAccountCreatedEmail,
  sendAccountCreatedEmailSafe,
  sendPasswordResetEmail,
  sendPasswordResetEmailSafe
};
