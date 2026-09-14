const { Resend } = require('resend');
const { PrismaClient } = require('@prisma/client');

const resend = new Resend(process.env.RESEND_API_KEY);
const prisma = new PrismaClient();

const FROM_EMAIL = 'KRE8 <newsletter@mail.kre8.ng>';
const BATCH_SIZE = 40;
const BATCH_DELAY_MS = 1000;

const COLORS = {
  cream: '#EFEBE3',
  white: '#FFFFFF',
  ink: '#141414',
  muted: '#5C5C5C',
  faint: '#8A8A8A',
  green: '#1F7A3A',
  line: '#E8E2D6',
  ghost: '#D6D1C7',
  forest: '#163B24',
  forestText: '#C9DCCE'
};

function escapeHtml(value) {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function looksLikeFullDocument(html) {
  if (!html) return false;
  return /<!DOCTYPE html/i.test(html) || /<html[\s>]/i.test(html);
}

function pillHeader() {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.white};border-radius:999px;">
      <tr>
        <td style="padding:10px 18px;vertical-align:middle;">
          <a href="https://kre8.ng" style="text-decoration:none;color:${COLORS.ink};font-weight:800;font-size:18px;letter-spacing:-0.03em;">
            <span style="display:inline-block;width:10px;height:10px;background:${COLORS.green};border-radius:3px;margin-right:8px;vertical-align:middle;"></span>KRE8
          </a>
        </td>
        <td align="right" style="padding:10px 18px;vertical-align:middle;font-size:13px;">
          <a href="https://kre8.ng/jobs" style="color:${COLORS.muted};text-decoration:none;">Browse Jobs</a>
        </td>
      </tr>
    </table>
  `;
}

function footerBlock(unsubscribeEmail) {
  const unsub = unsubscribeEmail
    ? `<a href="https://kre8.ng/unsubscribe?email=${encodeURIComponent(unsubscribeEmail)}" style="color:${COLORS.faint};text-decoration:underline;">Unsubscribe</a>`
    : `<a href="https://kre8.ng/settings" style="color:${COLORS.faint};text-decoration:underline;">Email preferences</a>`;

  return `
    <p style="margin:0 0 8px;font-size:13px;color:${COLORS.muted};">
      <a href="https://kre8.ng/about" style="color:${COLORS.muted};text-decoration:none;">About</a>
      &nbsp;·&nbsp;
      <a href="https://kre8.ng/jobs" style="color:${COLORS.muted};text-decoration:none;">Jobs</a>
      &nbsp;·&nbsp;
      <a href="https://kre8.ng/settings" style="color:${COLORS.muted};text-decoration:none;">Preferences</a>
      &nbsp;·&nbsp;
      ${unsub}
    </p>
    <p style="margin:0;font-size:12px;line-height:1.5;color:${COLORS.faint};">
      © 2026 KRE8 by MONARCHLTD. All rights reserved.<br>
      You received this because you have a KRE8 account.
    </p>
  `;
}

function createKRE8EmailTemplate(content, recipientName = '', options = {}) {
  const greeting = recipientName ? `Hi ${escapeHtml(recipientName)},` : 'Hello,';
  const previewText = options.previewText || 'An update from KRE8.';
  const unsubscribeEmail = options.unsubscribeEmail || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <title>KRE8</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.cream};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${COLORS.ink};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${escapeHtml(previewText)}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.cream};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td style="padding-bottom:16px;">${pillHeader()}</td>
          </tr>
          <tr>
            <td style="background:${COLORS.white};border-radius:24px;padding:36px 32px;">
              <p style="margin:0 0 16px;font-size:16px;font-weight:600;color:${COLORS.ink};">${greeting}</p>
              <div style="font-size:15px;line-height:1.6;color:${COLORS.muted};">
                ${content}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 12px 8px;text-align:center;">
              ${footerBlock(unsubscribeEmail)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function wrapNewsletterHtml(htmlContent, recipientName, unsubscribeEmail, previewText) {
  if (looksLikeFullDocument(htmlContent)) {
    const unsub = `
      <div style="max-width:600px;margin:0 auto;padding:16px;text-align:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:${COLORS.faint};">
        ${footerBlock(unsubscribeEmail)}
      </div>`;
    return htmlContent.replace(/<\/body>/i, `${unsub}</body>`);
  }

  return createKRE8EmailTemplate(htmlContent, recipientName, {
    previewText: previewText || 'An update from KRE8.',
    unsubscribeEmail
  });
}

function primaryButton(href, label) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0 8px;">
      <tr>
        <td style="border-radius:999px;background:${COLORS.green};">
          <a href="${href}" style="display:inline-block;padding:14px 26px;color:${COLORS.white};text-decoration:none;font-weight:700;font-size:15px;">
            ${label}
          </a>
        </td>
      </tr>
    </table>
  `;
}

function infoCard(innerHtml) {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:${COLORS.cream};border-radius:16px;">
      <tr>
        <td style="padding:16px 18px;font-size:14px;line-height:1.55;color:${COLORS.ink};">
          ${innerHtml}
        </td>
      </tr>
    </table>
  `;
}

async function sendToAllUsers(subject, htmlContent, userTypeFilter = 'all', previewText = '') {
  try {
    console.log('Starting newsletter send process...');
    console.log(`User type filter: ${userTypeFilter}`);

    const whereClause = { emailSubscribed: true };
    if (userTypeFilter && userTypeFilter !== 'all') {
      whereClause.userType = userTypeFilter;
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: { id: true, email: true, fullName: true, userType: true }
    });

    const usersWithEmail = users.filter(user => user.email);
    const totalUsers = usersWithEmail.length;
    console.log(`Found ${totalUsers} subscribed users with valid emails${userTypeFilter !== 'all' ? ` with userType: ${userTypeFilter}` : ''}`);

    if (totalUsers === 0) {
      return { success: 0, failed: 0, total: 0, errors: [] };
    }

    let successCount = 0;
    let failedCount = 0;
    const errors = [];

    for (let i = 0; i < usersWithEmail.length; i += BATCH_SIZE) {
      const batch = usersWithEmail.slice(i, i + BATCH_SIZE);
      console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} users)`);

      const batchPromises = batch.map(async (user) => {
        try {
          const finalHtmlContent = wrapNewsletterHtml(
            htmlContent,
            user.fullName,
            user.email,
            previewText
          );

          const result = await resend.emails.send({
            from: FROM_EMAIL,
            to: [user.email],
            subject: subject,
            html: finalHtmlContent
          });

          if (result.error) {
            throw new Error(result.error.message);
          }

          console.log(`Email sent to ${user.email} (${user.userType})`);
          return { success: true, email: user.email };
        } catch (error) {
          console.error(`Failed to send to ${user.email}:`, error.message);
          return { success: false, email: user.email, error: error.message };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      batchResults.forEach(result => {
        if (result.success) successCount++;
        else {
          failedCount++;
          errors.push({ email: result.email, error: result.error });
        }
      });

      if (i + BATCH_SIZE < usersWithEmail.length) {
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }

    await prisma.user.updateMany({
      where: { id: { in: usersWithEmail.map(u => u.id) } },
      data: { lastNewsletterSent: new Date() }
    });

    return { success: successCount, failed: failedCount, total: totalUsers, errors };
  } catch (error) {
    console.error('Error in sendToAllUsers:', error);
    throw new Error(`Failed to send newsletter: ${error.message}`);
  }
}

async function unsubscribeUser(email) {
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { success: false, message: 'User not found' };
    await prisma.user.update({
      where: { email },
      data: { emailSubscribed: false, emailUnsubscribedAt: new Date() }
    });
    return { success: true, message: 'Successfully unsubscribed from newsletter' };
  } catch (error) {
    console.error('Error unsubscribing user:', error);
    throw new Error(`Failed to unsubscribe: ${error.message}`);
  }
}

async function sendSingleEmail(to, subject, htmlContent) {
  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject: subject,
      html: htmlContent
    });
    if (result.error) throw new Error(result.error.message);
    return { success: true };
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

async function canSendEmailToUser(userId) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, fullName: true, emailSubscribed: true }
    });
    if (!user) return { canSend: false };
    if (!user.email || user.emailSubscribed === false) return { canSend: false };
    return { canSend: true, email: user.email, fullName: user.fullName };
  } catch (error) {
    console.error('Error checking user email permissions:', error);
    return { canSend: false };
  }
}

function getCompanyName(gig) {
  return gig.companyName || gig.createdBy?.company?.companyName || gig.createdBy?.fullName || 'A company';
}

async function sendNewApplicationEmail(application) {
  try {
    const gigCreator = await canSendEmailToUser(application.gig.createdById);
    if (!gigCreator.canSend) return { success: false, error: 'User cannot receive emails' };
    const coverLetterPreview = application.message
      ? escapeHtml(application.message.substring(0, 150) + (application.message.length > 150 ? '...' : ''))
      : 'No cover letter provided';
    const proposedRate = application.proposedRate ? `NGN ${application.proposedRate}` : 'Not specified';
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.green};font-weight:700;">New application</p>
      <p style="margin:0 0 16px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">Someone applied to ${escapeHtml(application.gig.title)}.</p>
      ${infoCard(`<strong>Applicant:</strong> ${escapeHtml(application.applicant.fullName)}<br><strong>Proposed rate:</strong> ${escapeHtml(proposedRate)}`)}
      <p style="margin:0 0 8px;color:${COLORS.ink};"><strong>Cover letter</strong></p>
      <p style="margin:0 0 8px;color:${COLORS.muted};">&ldquo;${coverLetterPreview}&rdquo;</p>
      ${primaryButton(`https://kre8.ng/gig/${application.gigId}/applications`, 'View application')}
    `;
    const html = createKRE8EmailTemplate(content, gigCreator.fullName, {
      previewText: `${application.applicant.fullName} applied to ${application.gig.title}.`,
      unsubscribeEmail: gigCreator.email
    });
    return await sendSingleEmail(gigCreator.email, `New application for ${application.gig.title}`, html);
  } catch (error) {
    console.error('Error sending new application email:', error);
    return { success: false, error: error.message };
  }
}

async function sendApplicationAcceptedEmail(application) {
  try {
    const applicant = await canSendEmailToUser(application.applicantId);
    if (!applicant.canSend) return { success: false, error: 'User cannot receive emails' };
    const companyName = getCompanyName(application.gig);
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.green};font-weight:700;">Application update</p>
      <p style="margin:0 0 16px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">Your application was accepted.</p>
      ${infoCard(`<strong>Gig:</strong> ${escapeHtml(application.gig.title)}<br><strong>Company:</strong> ${escapeHtml(companyName)}`)}
      <p style="margin:0 0 8px;">They want to move forward. Check messages for next steps, timeline, and anything they still need from you.</p>
      ${primaryButton(`https://kre8.ng/gig/${application.gigId}`, 'View gig')}
    `;
    const html = createKRE8EmailTemplate(content, applicant.fullName, {
      previewText: `${companyName} accepted your application for ${application.gig.title}.`,
      unsubscribeEmail: applicant.email
    });
    return await sendSingleEmail(applicant.email, `Your application for ${application.gig.title} was accepted`, html);
  } catch (error) {
    console.error('Error sending application accepted email:', error);
    return { success: false, error: error.message };
  }
}

async function sendApplicationRejectedEmail(application) {
  try {
    const applicant = await canSendEmailToUser(application.applicantId);
    if (!applicant.canSend) return { success: false, error: 'User cannot receive emails' };
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.green};font-weight:700;">Application update</p>
      <p style="margin:0 0 16px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">An update on ${escapeHtml(application.gig.title)}.</p>
      ${infoCard(`<strong>Gig:</strong> ${escapeHtml(application.gig.title)}`)}
      <p style="margin:0 0 8px;">They went with someone else for this one. Keep the profile tight and apply to the next fit.</p>
      ${primaryButton('https://kre8.ng/gigs', 'Browse more gigs')}
    `;
    const html = createKRE8EmailTemplate(content, applicant.fullName, {
      previewText: `Update on your application for ${application.gig.title}.`,
      unsubscribeEmail: applicant.email
    });
    return await sendSingleEmail(applicant.email, `Update on your application for ${application.gig.title}`, html);
  } catch (error) {
    console.error('Error sending application rejected email:', error);
    return { success: false, error: error.message };
  }
}

async function sendContactIntentEmail(applicantId, companyName, contactMethod) {
  try {
    const applicant = await canSendEmailToUser(applicantId);
    if (!applicant.canSend) return { success: false, error: 'User cannot receive emails' };
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.green};font-weight:700;">Incoming contact</p>
      <p style="margin:0 0 16px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};">${escapeHtml(companyName)} is about to reach you.</p>
      ${infoCard(`<strong>Company:</strong> ${escapeHtml(companyName)}<br><strong>How:</strong> ${escapeHtml(contactMethod)}`)}
      <p style="margin:0 0 8px;">Watch your ${escapeHtml(contactMethod)}. Reply quickly, keep work samples ready, and ask what the project actually needs.</p>
      ${primaryButton('https://kre8.ng/profile', 'View your profile')}
    `;
    const html = createKRE8EmailTemplate(content, applicant.fullName, {
      previewText: `${companyName} is about to reach you via ${contactMethod}.`,
      unsubscribeEmail: applicant.email
    });
    return await sendSingleEmail(applicant.email, `${companyName} is about to reach you via ${contactMethod}`, html);
  } catch (error) {
    console.error('Error sending contact intent email:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  sendToAllUsers,
  unsubscribeUser,
  sendSingleEmail,
  canSendEmailToUser,
  getCompanyName,
  createKRE8EmailTemplate,
  sendNewApplicationEmail,
  sendApplicationAcceptedEmail,
  sendApplicationRejectedEmail,
  sendContactIntentEmail
};
