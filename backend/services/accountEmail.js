const { sendSingleEmail } = require('./emailService');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
    <body style="margin:0;padding:24px;background:#f4f7f5;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1a1a;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
        <div style="background:#00b36b;padding:28px 24px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:26px;">KRE8</h1>
        </div>
        <div style="padding:28px 24px;">
          <p style="font-size:18px;font-weight:600;margin:0 0 16px;">Hi ${firstName},</p>
          <p style="line-height:1.6;color:#444;margin:0 0 16px;">Your KRE8 account is live. Next, pick how you want to use the platform and finish your profile so clients and creatives can find you.</p>
          ${username ? `<p style="line-height:1.6;color:#444;margin:0 0 16px;">Your username: <strong>@${username}</strong></p>` : ''}
          <p style="line-height:1.6;color:#444;margin:0 0 8px;">On the next screen you will:</p>
          <ul style="color:#444;line-height:1.6;padding-left:20px;">
            <li>Choose Creative or Client</li>
            <li>Add the details that complete your profile</li>
            <li>Start applying for gigs or posting work</li>
          </ul>
          <p style="margin:28px 0;">
            <a href="https://kre8.ng/choose-type" style="display:inline-block;background:#00b36b;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600;">Finish your profile</a>
          </p>
          <p style="line-height:1.6;color:#666;font-size:14px;margin:0;">If you did not create this account, you can ignore this email.</p>
        </div>
        <div style="background:#f4f7f5;padding:16px 24px;text-align:center;color:#666;font-size:12px;">
          <p style="margin:0 0 6px;">© 2026 KRE8. All rights reserved.</p>
          <p style="margin:0;"><a href="https://kre8.ng" style="color:#00b36b;text-decoration:none;">kre8.ng</a></p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendSingleEmail(
    user.email,
    'Welcome to KRE8 — finish setting up your profile',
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
    <body style="margin:0;padding:24px;background:#f4f7f5;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1a1a;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
        <div style="background:#00b36b;padding:28px 24px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:26px;">KRE8</h1>
        </div>
        <div style="padding:28px 24px;">
          <p style="font-size:18px;font-weight:600;margin:0 0 16px;">Hi ${firstName},</p>
          <p style="line-height:1.6;color:#444;margin:0 0 16px;">We received a request to reset the password for your KRE8 account. Use the button below to choose a new password.</p>
          <p style="margin:28px 0;">
            <a href="${safeUrl}" style="display:inline-block;background:#00b36b;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600;">Reset password</a>
          </p>
          <p style="line-height:1.6;color:#444;margin:0 0 16px;">This link expires in 30 minutes and can be used once.</p>
          <p style="line-height:1.6;color:#666;font-size:14px;margin:0;">If you did not ask for this, you can ignore this email. Your password will stay the same.</p>
        </div>
        <div style="background:#f4f7f5;padding:16px 24px;text-align:center;color:#666;font-size:12px;">
          <p style="margin:0 0 6px;">© 2026 KRE8. All rights reserved.</p>
          <p style="margin:0;"><a href="https://kre8.ng" style="color:#00b36b;text-decoration:none;">kre8.ng</a></p>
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
