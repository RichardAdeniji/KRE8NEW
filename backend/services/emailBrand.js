/**
 * KRE8 email design system — matches the kre8-newsletter-template pattern:
 * paper #F4F1EC, ink #1A1A1A, leaf #31C48D / #238550, hard borders + offset shadows.
 * Safe for Resend / major clients (tables + inline styles).
 */

const COLORS = {
  paper: '#F4F1EC',
  white: '#FFFFFF',
  ink: '#1A1A1A',
  muted: '#3D3D3D',
  faint: '#6B6B6B',
  leaf: '#31C48D',
  forest: '#238550',
  forestDeep: '#0D3A25',
  cardDark: '#262626',
  cardDarkInner: '#2E2E2E',
  cardWarm: '#EAE5DF',
};

const FONT_DISPLAY = "'Inter Tight',Helvetica,Arial,sans-serif";
const FONT_BODY = "'Instrument Sans',Helvetica,Arial,sans-serif";
const LOGO_URL = 'https://kre8.ng/Logo.png';
const SITE = 'https://kre8.ng';

function escapeHtml(value) {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function looksLikeFullDocument(html) {
  if (!html) return false;
  return /<!DOCTYPE html/i.test(html) || /<html[\s>]/i.test(html);
}

function brandButton(href, label, variant = 'leaf') {
  const bg = variant === 'paper' ? COLORS.paper : COLORS.leaf;
  const color = COLORS.ink;
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0;">
      <tr>
        <td bgcolor="${bg}" style="background:${bg};border:3px solid ${COLORS.ink};border-radius:999px;box-shadow:5px 5px 0 ${COLORS.ink};">
          <a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 28px;font-family:${FONT_DISPLAY};font-weight:800;font-size:16px;color:${color};letter-spacing:-0.01em;text-decoration:none;">${escapeHtml(label)}</a>
        </td>
      </tr>
    </table>`;
}

function infoCard(innerHtml) {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:${COLORS.cardWarm};border:3px solid ${COLORS.ink};border-radius:18px;box-shadow:4px 4px 0 ${COLORS.ink};">
      <tr>
        <td style="padding:16px 18px;font-family:${FONT_BODY};font-size:15px;line-height:1.55;color:${COLORS.ink};">${innerHtml}</td>
      </tr>
    </table>`;
}

function footerBlock(unsubscribeEmail) {
  const unsubUrl = unsubscribeEmail
    ? `${SITE}/unsubscribe?email=${encodeURIComponent(unsubscribeEmail)}`
    : `${SITE}/legal`;
  const unsubLabel = unsubscribeEmail ? 'Unsubscribe' : 'Legal';

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center" style="padding:0 0 8px;">
        <a href="${SITE}" style="font-family:${FONT_DISPLAY};font-weight:800;font-size:20px;letter-spacing:-0.03em;color:${COLORS.forest};text-decoration:none;">kre8.ng</a>
      </td></tr>
      <tr><td align="center" style="padding:0 0 12px;">
        <p style="margin:0;font-family:${FONT_BODY};font-weight:500;font-size:14px;line-height:20px;color:${COLORS.muted};">Create. Share. Earn.</p>
      </td></tr>
      <tr><td align="center" style="padding:0 0 16px;">
        <p style="margin:0;font-family:${FONT_BODY};font-weight:600;font-size:14px;color:${COLORS.ink};">
          <a href="https://instagram.com/try.kre8" style="color:${COLORS.ink};text-decoration:none;">Instagram</a>
          &nbsp;&bull;&nbsp;
          <a href="https://x.com/usekre8" style="color:${COLORS.ink};text-decoration:none;">X</a>
          &nbsp;&bull;&nbsp;
          <a href="${SITE}/contact" style="color:${COLORS.ink};text-decoration:none;">Help</a>
        </p>
      </td></tr>
      <tr><td align="center">
        <p style="margin:0;font-family:${FONT_BODY};font-weight:500;font-size:12px;line-height:18px;color:${COLORS.faint};">
          You are getting this because you signed up at kre8.ng.<br>
          <a href="${unsubUrl}" style="color:${COLORS.faint};text-decoration:underline;">${unsubLabel}</a>
          &nbsp;&bull;&nbsp;
          <a href="${SITE}/legal" style="color:${COLORS.faint};text-decoration:underline;">Legal</a><br>
          © ${new Date().getFullYear()} KRE8 by MONARCHLTD. Nigeria.
        </p>
      </td></tr>
    </table>`;
}

function headerBlock() {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="left" style="padding:0 0 24px;">
          <a href="${SITE}" style="text-decoration:none;">
            <img src="${LOGO_URL}" alt="KRE8" width="72" height="36" style="display:block;width:72px;height:auto;border:0;" />
          </a>
        </td>
        <td align="right" style="padding:0 0 24px;vertical-align:middle;">
          <a href="${SITE}/home" style="font-family:${FONT_BODY};font-weight:600;font-size:13px;color:${COLORS.muted};text-decoration:none;">Open feed</a>
        </td>
      </tr>
    </table>`;
}

/**
 * Transactional / simple body email — neo-brutalist shell around HTML content.
 */
function createKRE8EmailTemplate(content, recipientName = '', options = {}) {
  const greeting = recipientName
    ? `Hi ${escapeHtml(recipientName)},`
    : '';
  const previewText = options.previewText || 'An update from KRE8.';
  const unsubscribeEmail = options.unsubscribeEmail || '';
  const title = options.title || 'KRE8';

  const greetingHtml = greeting
    ? `<p style="margin:0 0 12px;font-family:${FONT_BODY};font-weight:600;font-size:16px;color:${COLORS.ink};">${greeting}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light only">
  <meta name="x-apple-disable-message-reformatting">
  <title>${escapeHtml(title)}</title>
  <!--[if !mso]><!-->
  <link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@700;800&family=Instrument+Sans:wght@500;600&display=swap" rel="stylesheet">
  <!--<![endif]-->
</head>
<body style="margin:0;padding:0;background:${COLORS.paper};-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${COLORS.paper};">${escapeHtml(previewText)}&#847;&zwnj;&nbsp;</div>
  <table role="presentation" width="100%" bgcolor="${COLORS.paper}" style="background:${COLORS.paper};"><tr><td align="center" style="padding:28px 12px 40px;">
    <table role="presentation" width="600" style="width:600px;max-width:600px;">
      <tr><td style="padding:0 24px 8px;">${headerBlock()}</td></tr>
      <tr><td style="padding:0 24px;">
        <table role="presentation" width="100%" bgcolor="${COLORS.white}" style="background:${COLORS.white};border:3px solid ${COLORS.ink};border-radius:24px;box-shadow:6px 6px 0 ${COLORS.ink};">
          <tr><td style="padding:28px 26px;font-family:${FONT_BODY};font-size:16px;line-height:1.55;color:${COLORS.muted};">
            ${greetingHtml}
            ${content}
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:36px 24px 0;" align="center">${footerBlock(unsubscribeEmail)}</td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
}

/**
 * Newsletter: if admin pastes a full HTML document, keep it but ensure unsubscribe footer.
 * Otherwise wrap body content in the brand shell.
 */
function wrapNewsletterHtml(htmlContent, recipientName, unsubscribeEmail, previewText) {
  if (looksLikeFullDocument(htmlContent)) {
    const unsub = `
      <div style="max-width:600px;margin:24px auto;padding:16px;text-align:center;">
        ${footerBlock(unsubscribeEmail)}
      </div>`;
    if (/<\/body>/i.test(htmlContent)) {
      return htmlContent.replace(/<\/body>/i, `${unsub}</body>`);
    }
    return htmlContent + unsub;
  }

  const body = `
    <div style="font-family:${FONT_BODY};font-size:16px;line-height:1.6;color:${COLORS.muted};">
      ${htmlContent}
    </div>`;

  return createKRE8EmailTemplate(body, recipientName, {
    previewText: previewText || 'An update from KRE8.',
    unsubscribeEmail,
    title: 'KRE8',
  });
}

/** Closing green CTA band (matches newsletter closing section). */
function closingBand(headline, href, ctaLabel) {
  return `
    <table role="presentation" width="100%" bgcolor="${COLORS.forest}" style="background:${COLORS.forest};border-radius:22px;margin:20px 0 0;">
      <tr><td style="padding:28px 24px;">
        <div style="font-family:${FONT_DISPLAY};font-weight:800;font-size:26px;line-height:30px;letter-spacing:-0.03em;color:${COLORS.paper};">${escapeHtml(headline)}</div>
        ${brandButton(href, ctaLabel, 'paper')}
      </td></tr>
    </table>`;
}

module.exports = {
  COLORS,
  FONT_DISPLAY,
  FONT_BODY,
  SITE,
  escapeHtml,
  looksLikeFullDocument,
  brandButton,
  primaryButton: brandButton,
  infoCard,
  footerBlock,
  createKRE8EmailTemplate,
  wrapNewsletterHtml,
  closingBand,
};
