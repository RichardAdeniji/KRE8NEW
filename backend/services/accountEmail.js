const { sendSingleEmail } = require('./emailService');
const {
  COLORS,
  escapeHtml,
  createKRE8EmailTemplate,
  primaryButton,
  infoCard,
  closingBand,
} = require('./emailBrand');

function firstNameFrom(user) {
  const name = (user && user.fullName ? user.fullName : 'there').trim();
  return name.split(/\s+/)[0] || 'there';
}

async function sendAccountCreatedEmail(user) {
  if (!user || !user.email) {
    return { success: false, error: 'Missing user email' };
  }

  const firstName = firstNameFrom(user);
  const username = user.username ? String(user.username) : '';

  const content = `
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.forest};font-weight:700;">Welcome</p>
    <p style="margin:0 0 16px;font-family:'Inter Tight',Helvetica,Arial,sans-serif;font-size:28px;line-height:1.15;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">
      You are in, ${escapeHtml(firstName)}.
    </p>
    <p style="margin:0 0 14px;color:${COLORS.muted};">
      KRE8 is where Nigerian creators turn music, video, design, lessons and other digital work into income.
    </p>
    <p style="margin:0 0 14px;color:${COLORS.muted};">
      Publish a <strong style="color:${COLORS.ink};">Drop</strong> (free or paid), share it, and get paid when people unlock exclusive content.
    </p>
    ${
      username
        ? infoCard(`<strong>Your profile</strong><br>@${escapeHtml(username)}`)
        : ''
    }
    <p style="margin:18px 0 8px;font-weight:700;color:${COLORS.ink};">Get started</p>
    <ol style="margin:0 0 8px;padding-left:20px;color:${COLORS.muted};line-height:1.7;">
      <li>Finish your profile so fans can find you</li>
      <li>Create your first Drop — set a price or keep it free</li>
      <li>Share the link and earn when people unlock your work</li>
      <li>Track sales and withdrawals in Wallet</li>
    </ol>
    ${primaryButton('https://kre8.ng/choose-type', 'Finish your profile')}
    <p style="margin:12px 0 0;">
      <a href="https://kre8.ng/home" style="color:${COLORS.forest};font-weight:700;text-decoration:none;">Explore the feed →</a>
    </p>
    ${closingBand('Create. Share. Earn.', 'https://kre8.ng/drops/create', 'Publish a Drop')}
    <p style="margin:20px 0 0;font-size:13px;color:${COLORS.faint};">
      If you did not create this account, you can ignore this email.
    </p>
  `;

  const html = createKRE8EmailTemplate(content, firstName, {
    previewText: 'Welcome to KRE8 — Create. Share. Earn.',
    unsubscribeEmail: user.email,
    title: 'Welcome to KRE8',
  });

  return sendSingleEmail(
    user.email,
    'Welcome to KRE8 — Create. Share. Earn.',
    html,
    { senderType: 'welcome' }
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

  const firstName = firstNameFrom(user);

  const content = `
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.forest};font-weight:700;">Security</p>
    <p style="margin:0 0 16px;font-family:'Inter Tight',Helvetica,Arial,sans-serif;font-size:26px;line-height:1.15;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">
      Reset your password
    </p>
    <p style="margin:0 0 14px;color:${COLORS.muted};">
      We received a request to reset the password for your KRE8 account. Use the button below to choose a new one.
    </p>
    ${infoCard('<strong>This link expires in 30 minutes</strong> and can be used once.')}
    ${primaryButton(resetUrl, 'Reset password')}
    <p style="margin:16px 0 0;font-size:13px;color:${COLORS.faint};line-height:1.5;">
      If you did not ask for this, ignore this email. Your password will stay the same.
    </p>
  `;

  const html = createKRE8EmailTemplate(content, firstName, {
    previewText: 'Reset your KRE8 password — link expires in 30 minutes.',
    title: 'Reset your KRE8 password',
  });

  return sendSingleEmail(user.email, 'Reset your KRE8 password', html, {
    senderType: 'security',
  });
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
  sendPasswordResetEmailSafe,
};
