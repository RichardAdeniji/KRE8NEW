const { Resend } = require('resend');
const { PrismaClient } = require('@prisma/client');
const {
  COLORS,
  escapeHtml,
  createKRE8EmailTemplate,
  wrapNewsletterHtml,
  primaryButton,
  infoCard,
} = require('./emailBrand');

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const prisma = new PrismaClient();

const FROM_EMAIL = 'KRE8 <newsletter@mail.kre8.ng>';
const BATCH_SIZE = 40;
const BATCH_DELAY_MS = 1000;

/** Allowed newsletter audience filters. */
const NEWSLETTER_AUDIENCES = ['all', 'creative', 'staff', 'test'];

/**
 * Build Prisma `where` for newsletter recipients.
 * - all: every subscribed user
 * - creative: subscribed creatives
 * - staff: subscribed admin + super_admin (userType or role)
 * - test: super_admin only (ignores emailSubscribed so you can always test)
 */
function buildAudienceWhere(userTypeFilter = 'all') {
  const filter = String(userTypeFilter || 'all').toLowerCase();

  if (filter === 'test') {
    // Super admins only — no subscription gate so tests always reach you
    return { userType: 'super_admin' };
  }

  if (filter === 'staff') {
    return {
      AND: [
        { emailSubscribed: true },
        {
          OR: [
            { userType: { in: ['admin', 'super_admin'] } },
            { role: { in: ['admin', 'super_admin'] } },
          ],
        },
      ],
    };
  }

  if (filter === 'creative') {
    return { emailSubscribed: true, userType: 'creative' };
  }

  // all (default)
  return { emailSubscribed: true };
}

async function sendToAllUsers(subject, htmlContent, userTypeFilter = 'all', previewText = '') {
  const filter = String(userTypeFilter || 'all').toLowerCase();

  try {
    if (!resend) {
      console.warn('RESEND_API_KEY not set, skipping email send');
      return {
        sent: 0,
        failed: 0,
        total: 0,
        errors: ['Email service not configured (RESEND_API_KEY missing)'],
        audience: filter,
      };
    }

    if (!NEWSLETTER_AUDIENCES.includes(filter)) {
      return {
        sent: 0,
        failed: 0,
        total: 0,
        errors: [`Invalid audience "${filter}". Use: ${NEWSLETTER_AUDIENCES.join(', ')}`],
        audience: filter,
      };
    }

    console.log('Starting newsletter send process...');
    console.log(`User type filter: ${filter}`);

    const whereClause = buildAudienceWhere(filter);

    let users;
    try {
      users = await prisma.user.findMany({
        where: whereClause,
        select: { id: true, email: true, fullName: true, userType: true, role: true },
      });
    } catch (queryError) {
      console.error('Newsletter audience query failed:', queryError);
      return {
        sent: 0,
        failed: 0,
        total: 0,
        errors: [`Audience query failed: ${queryError.message}`],
        audience: filter,
      };
    }

    const usersWithEmail = (users || []).filter((user) => user.email && String(user.email).includes('@'));
    const totalUsers = usersWithEmail.length;
    console.log(`Found ${totalUsers} recipients for audience "${filter}"`);

    if (totalUsers === 0) {
      return {
        sent: 0,
        failed: 0,
        total: 0,
        errors: [],
        audience: filter,
        message: `No recipients matched audience "${filter}"`,
      };
    }

    let successCount = 0;
    let failedCount = 0;
    const errors = [];

    for (let i = 0; i < usersWithEmail.length; i += BATCH_SIZE) {
      const batch = usersWithEmail.slice(i, i + BATCH_SIZE);
      const batchPromises = batch.map(async (user) => {
        try {
          const finalHtmlContent = wrapNewsletterHtml(
            htmlContent,
            user.fullName,
            user.email,
            previewText || ''
          );
          const result = await resend.emails.send({
            from: FROM_EMAIL,
            to: [user.email],
            subject,
            html: finalHtmlContent,
          });
          if (result.error) throw new Error(result.error.message || JSON.stringify(result.error));
          console.log(`Email sent to ${user.email} (${user.userType || user.role})`);
          return { success: true, email: user.email };
        } catch (error) {
          console.error(`Failed to send to ${user.email}:`, error.message);
          return { success: false, email: user.email, error: error.message };
        }
      });
      const batchResults = await Promise.all(batchPromises);
      batchResults.forEach((result) => {
        if (result.success) successCount++;
        else {
          failedCount++;
          errors.push({ email: result.email, error: result.error });
        }
      });
      if (i + BATCH_SIZE < usersWithEmail.length) {
        await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }

    // Do not stamp lastNewsletterSent for pure test sends
    if (filter !== 'test' && usersWithEmail.length > 0) {
      try {
        await prisma.user.updateMany({
          where: { id: { in: usersWithEmail.map((u) => u.id) } },
          data: { lastNewsletterSent: new Date() },
        });
      } catch (stampError) {
        console.error('lastNewsletterSent update failed:', stampError.message);
      }
    }

    return {
      sent: successCount,
      failed: failedCount,
      total: totalUsers,
      errors,
      audience: filter,
    };
  } catch (error) {
    console.error('Error in sendToAllUsers:', error);
    // Never throw — return structured failure so the route stays 200/4xx with detail
    return {
      sent: 0,
      failed: 0,
      total: 0,
      errors: [error.message || 'Unknown send error'],
      audience: filter,
    };
  }
}

async function unsubscribeUser(email) {
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { success: false, message: 'User not found' };
    await prisma.user.update({
      where: { email },
      data: { emailSubscribed: false, emailUnsubscribedAt: new Date() },
    });
    return { success: true, message: 'Successfully unsubscribed from newsletter' };
  } catch (error) {
    throw new Error(`Failed to unsubscribe: ${error.message}`);
  }
}

async function sendSingleEmail(to, subject, htmlContent) {
  try {
    if (!resend) {
      console.warn('RESEND_API_KEY not set, skipping email send');
      return { success: false, error: 'Email service not configured' };
    }

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject,
      html: htmlContent,
    });
    if (result.error) throw new Error(result.error.message);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function canSendEmailToUser(userId) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, fullName: true, emailSubscribed: true },
    });
    if (!user) return { canSend: false };
    if (!user.email || user.emailSubscribed === false) return { canSend: false };
    return { canSend: true, email: user.email, fullName: user.fullName };
  } catch (error) {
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
      ? escapeHtml(
          application.message.substring(0, 150) +
            (application.message.length > 150 ? '...' : '')
        )
      : 'No cover letter provided';
    const proposedRate = application.proposedRate ? `NGN ${application.proposedRate}` : 'Not specified';
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.forest};font-weight:700;">New application</p>
      <p style="margin:0 0 16px;font-size:24px;line-height:1.2;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};font-family:'Inter Tight',Helvetica,Arial,sans-serif;">Someone applied to ${escapeHtml(application.gig.title)}.</p>
      ${infoCard(`<strong>Applicant:</strong> ${escapeHtml(application.applicant.fullName)}<br><strong>Proposed rate:</strong> ${escapeHtml(proposedRate)}`)}
      <p style="margin:0 0 8px;color:${COLORS.ink};"><strong>Cover letter</strong></p>
      <p style="margin:0 0 8px;color:${COLORS.muted};">&ldquo;${coverLetterPreview}&rdquo;</p>
      ${primaryButton(`https://kre8.ng/home`, 'Open KRE8')}
    `;
    const html = createKRE8EmailTemplate(content, gigCreator.fullName, {
      previewText: `${application.applicant.fullName} applied to ${application.gig.title}.`,
      unsubscribeEmail: gigCreator.email,
    });
    return await sendSingleEmail(gigCreator.email, `New application for ${application.gig.title}`, html);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function sendApplicationAcceptedEmail(application) {
  try {
    const applicant = await canSendEmailToUser(application.applicantId);
    if (!applicant.canSend) return { success: false, error: 'User cannot receive emails' };
    const companyName = getCompanyName(application.gig);
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.forest};font-weight:700;">Application update</p>
      <p style="margin:0 0 16px;font-size:24px;line-height:1.2;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};font-family:'Inter Tight',Helvetica,Arial,sans-serif;">Your application was accepted.</p>
      ${infoCard(`<strong>Gig:</strong> ${escapeHtml(application.gig.title)}<br><strong>Company:</strong> ${escapeHtml(companyName)}`)}
      <p style="margin:0 0 8px;">They want to move forward. Check messages for next steps.</p>
      ${primaryButton('https://kre8.ng/home', 'Open KRE8')}
    `;
    const html = createKRE8EmailTemplate(content, applicant.fullName, {
      previewText: `${companyName} accepted your application for ${application.gig.title}.`,
      unsubscribeEmail: applicant.email,
    });
    return await sendSingleEmail(
      applicant.email,
      `Your application for ${application.gig.title} was accepted`,
      html
    );
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function sendApplicationRejectedEmail(application) {
  try {
    const applicant = await canSendEmailToUser(application.applicantId);
    if (!applicant.canSend) return { success: false, error: 'User cannot receive emails' };
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.forest};font-weight:700;">Application update</p>
      <p style="margin:0 0 16px;font-size:24px;line-height:1.2;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};font-family:'Inter Tight',Helvetica,Arial,sans-serif;">An update on ${escapeHtml(application.gig.title)}.</p>
      ${infoCard(`<strong>Gig:</strong> ${escapeHtml(application.gig.title)}`)}
      <p style="margin:0 0 8px;">They went with someone else for this one.</p>
      ${primaryButton('https://kre8.ng/browse-creatives', 'Browse creators')}
    `;
    const html = createKRE8EmailTemplate(content, applicant.fullName, {
      previewText: `Update on your application for ${application.gig.title}.`,
      unsubscribeEmail: applicant.email,
    });
    return await sendSingleEmail(
      applicant.email,
      `Update on your application for ${application.gig.title}`,
      html
    );
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function sendContactIntentEmail(applicantId, companyName, contactMethod) {
  try {
    const applicant = await canSendEmailToUser(applicantId);
    if (!applicant.canSend) return { success: false, error: 'User cannot receive emails' };
    const content = `
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${COLORS.forest};font-weight:700;">Incoming contact</p>
      <p style="margin:0 0 16px;font-size:24px;line-height:1.2;letter-spacing:-0.03em;font-weight:800;color:${COLORS.ink};font-family:'Inter Tight',Helvetica,Arial,sans-serif;">${escapeHtml(companyName)} is about to reach you.</p>
      ${infoCard(`<strong>Company:</strong> ${escapeHtml(companyName)}<br><strong>How:</strong> ${escapeHtml(contactMethod)}`)}
      <p style="margin:0 0 8px;">Watch your ${escapeHtml(contactMethod)}.</p>
      ${primaryButton('https://kre8.ng/profile', 'View your profile')}
    `;
    const html = createKRE8EmailTemplate(content, applicant.fullName, {
      previewText: `${companyName} is about to reach you via ${contactMethod}.`,
      unsubscribeEmail: applicant.email,
    });
    return await sendSingleEmail(
      applicant.email,
      `${companyName} is about to reach you via ${contactMethod}`,
      html
    );
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  NEWSLETTER_AUDIENCES,
  buildAudienceWhere,
  sendToAllUsers,
  unsubscribeUser,
  sendSingleEmail,
  canSendEmailToUser,
  getCompanyName,
  createKRE8EmailTemplate,
  wrapNewsletterHtml,
  sendNewApplicationEmail,
  sendApplicationAcceptedEmail,
  sendApplicationRejectedEmail,
  sendContactIntentEmail,
};
