/**
 * KRE8 Drops — purchase confirmation emails (buyer + creator/seller)
 */

const {
  sendSingleEmail,
  createKRE8EmailTemplate,
  canSendEmailToUser,
} = require('./emailService');

function escapeHtml(value) {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatNairaFromKobo(kobo) {
  const n = Number(kobo) || 0;
  const naira = n / 100;
  return `₦${naira.toLocaleString('en-NG', {
    minimumFractionDigits: n % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function firstName(fullName) {
  const n = String(fullName || 'there').trim();
  return n.split(/\s+/)[0] || 'there';
}

const COLORS = {
  green: '#1F7A3A',
  ink: '#141414',
  muted: '#5C5C5C',
  cream: '#EFEBE3',
};

function infoCard(innerHtml) {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:${COLORS.cream};border-radius:16px;">
      <tr>
        <td style="padding:16px 18px;font-size:14px;line-height:1.55;color:${COLORS.ink};">${innerHtml}</td>
      </tr>
    </table>
  `;
}

function primaryButton(href, label) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0 8px;">
      <tr>
        <td style="border-radius:999px;background:${COLORS.green};">
          <a href="${href}" style="display:inline-block;padding:14px 26px;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;">${label}</a>
        </td>
      </tr>
    </table>
  `;
}

/**
 * Send buyer receipt + seller sale notice after a successful Drop payment.
 * Safe to call fire-and-forget; never throws to the payment path.
 */
async function sendDropPurchaseEmails(prisma, {
  dropId,
  buyerId,
  amountKobo,
  currency = 'NGN',
  providerReference,
  commissionAmount,
  creatorNet,
  purchaseId,
}) {
  try {
    const drop = await prisma.drop.findUnique({
      where: { id: dropId },
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        coverImage: true,
        creatorId: true,
        creator: {
          select: {
            id: true,
            fullName: true,
            username: true,
            email: true,
          },
        },
      },
    });

    if (!drop) {
      return { success: false, error: 'Drop not found for email' };
    }

    const buyer = await prisma.user.findUnique({
      where: { id: buyerId },
      select: { id: true, fullName: true, email: true, username: true },
    });

    const frontendUrl = process.env.FRONTEND_URL || 'https://kre8.ng';
    const dropPath = `${frontendUrl}/drops/${drop.slug || drop.id}`;
    const libraryPath = `${frontendUrl}/library`;
    const salesPath = `${frontendUrl}/my-drops`;
    const paidLabel = formatNairaFromKobo(amountKobo);
    const netLabel = formatNairaFromKobo(creatorNet);
    const commissionLabel = formatNairaFromKobo(commissionAmount);
    const ref = providerReference || purchaseId || '—';
    const dropTitle = drop.title || 'Drop';

    const results = { buyer: null, seller: null };

    // —— Buyer receipt ——
    if (buyer?.email) {
      const content = `
        <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.green};font-weight:700;">Payment confirmed</p>
        <p style="margin:0 0 16px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">You’re in — access unlocked.</p>
        <p style="margin:0 0 8px;">Your payment for <strong style="color:${COLORS.ink};">${escapeHtml(dropTitle)}</strong> went through.</p>
        ${infoCard(`
          <strong>Drop:</strong> ${escapeHtml(dropTitle)}<br>
          <strong>Amount paid:</strong> ${escapeHtml(paidLabel)} ${escapeHtml(currency)}<br>
          <strong>Creator:</strong> ${escapeHtml(drop.creator?.fullName || drop.creator?.username || 'Creator')}<br>
          <strong>Reference:</strong> ${escapeHtml(ref)}
        `)}
        <p style="margin:0 0 8px;">Open your Library to watch or listen on KRE8. Video and audio stay on-site — no downloads.</p>
        ${primaryButton(libraryPath, 'Open Library')}
        <p style="margin:12px 0 0;font-size:13px;">
          <a href="${dropPath}" style="color:${COLORS.green};">View Drop</a>
        </p>
      `;
      const html = createKRE8EmailTemplate(content, firstName(buyer.fullName), {
        previewText: `Payment confirmed for ${dropTitle} — ${paidLabel}`,
        unsubscribeEmail: buyer.email,
      });
      results.buyer = await sendSingleEmail(
        buyer.email,
        `Payment confirmed — ${dropTitle}`,
        html
      );
    } else {
      results.buyer = { success: false, error: 'Buyer has no email' };
    }

    // —— Seller / creator sale notice ——
    const sellerCheck = await canSendEmailToUser(drop.creatorId);
    const sellerEmail = sellerCheck.canSend ? sellerCheck.email : drop.creator?.email;
    const sellerName = sellerCheck.fullName || drop.creator?.fullName;

    if (sellerEmail) {
      const content = `
        <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.green};font-weight:700;">New Drop sale</p>
        <p style="margin:0 0 16px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">You just made a sale.</p>
        <p style="margin:0 0 8px;"><strong style="color:${COLORS.ink};">${escapeHtml(dropTitle)}</strong> was purchased.</p>
        ${infoCard(`
          <strong>Buyer:</strong> ${escapeHtml(buyer?.fullName || buyer?.username || 'Buyer')}<br>
          <strong>Gross:</strong> ${escapeHtml(paidLabel)} ${escapeHtml(currency)}<br>
          <strong>Platform fee (10%):</strong> ${escapeHtml(commissionLabel)}<br>
          <strong>Your cut:</strong> ${escapeHtml(netLabel)} <span style="color:${COLORS.muted};">(added to wallet)</span><br>
          <strong>Reference:</strong> ${escapeHtml(ref)}
        `)}
        <p style="margin:0 0 8px;">Your share is in your creator wallet and ready for withdrawal when you want it.</p>
        ${primaryButton(salesPath, 'View your Drops')}
      `;
      const html = createKRE8EmailTemplate(content, firstName(sellerName), {
        previewText: `Sale on ${dropTitle} — you earned ${netLabel}`,
        unsubscribeEmail: sellerEmail,
      });
      results.seller = await sendSingleEmail(
        sellerEmail,
        `New sale — ${dropTitle}`,
        html
      );
    } else {
      results.seller = { success: false, error: 'Seller has no email' };
    }

    return { success: true, results };
  } catch (error) {
    console.error('Drop purchase emails failed:', error.message || error);
    return { success: false, error: error.message || String(error) };
  }
}

function sendDropPurchaseEmailsSafe(prisma, payload) {
  sendDropPurchaseEmails(prisma, payload).catch((err) => {
    console.error('Drop purchase email (safe) failed:', err.message || err);
  });
}

module.exports = {
  sendDropPurchaseEmails,
  sendDropPurchaseEmailsSafe,
  formatNairaFromKobo,
};
