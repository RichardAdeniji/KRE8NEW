const { Resend } = require('resend');
const { PrismaClient } = require('@prisma/client');

// Initialize Resend with API key from environment
const resend = new Resend(process.env.RESEND_API_KEY);
const prisma = new PrismaClient();

// Email configuration
const FROM_EMAIL = 'KRE8 <newsletter@mail.kre8.ng>';
const BATCH_SIZE = 40;
const BATCH_DELAY_MS = 1000; // 1 second delay between batches

/**
 * Send newsletter to all subscribed users
 * @param {string} subject - Email subject line
 * @param {string} htmlContent - HTML content of the email
 * @param {string} userTypeFilter - Optional filter by userType (e.g., 'freelancer', 'company', 'all')
 * @returns {Promise<{success: number, failed: number, total: number, errors: Array}>}
 */
async function sendToAllUsers(subject, htmlContent, userTypeFilter = 'all') {
  try {
    console.log('Starting newsletter send process...');
    console.log(`User type filter: ${userTypeFilter}`);

    // Build where clause based on userType filter
    const whereClause = {
      emailSubscribed: true
    };

    if (userTypeFilter && userTypeFilter !== 'all') {
      whereClause.userType = userTypeFilter;
    }

    // Fetch subscribed users based on filter
    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        fullName: true,
        userType: true
      }
    });

    // Filter out users without email addresses
    const usersWithEmail = users.filter(user => user.email !== null && user.email !== undefined && user.email !== '');

    const totalUsers = usersWithEmail.length;
    console.log(`Found ${totalUsers} subscribed users with valid emails${userTypeFilter !== 'all' ? ` with userType: ${userTypeFilter}` : ''}`);

    if (totalUsers === 0) {
      return {
        success: 0,
        failed: 0,
        total: 0,
        errors: []
      };
    }

    let successCount = 0;
    let failedCount = 0;
    const errors = [];

    // Process users in batches
    for (let i = 0; i < usersWithEmail.length; i += BATCH_SIZE) {
      const batch = usersWithEmail.slice(i, i + BATCH_SIZE);
      console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} users)`);

      const batchPromises = batch.map(async (user) => {
        try {
          // Append unsubscribe link to email content
          const unsubscribeLink = `https://kre8.ng/unsubscribe?email=${encodeURIComponent(user.email)}`;
          const unsubscribeHtml = `
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 12px;">
              <p style="margin: 0;">You received this email because you subscribed to KRE8 newsletters.</p>
              <p style="margin: 10px 0;">
                <a href="${unsubscribeLink}" style="color: #3b82f6; text-decoration: none;">Unsubscribe</a> from our newsletter.
              </p>
            </div>
          `;
          
          const finalHtmlContent = htmlContent + unsubscribeHtml;

          // Send email via Resend
          const result = await resend.emails.send({
            from: FROM_EMAIL,
            to: [user.email],
            subject: subject,
            html: finalHtmlContent
          });

          if (result.error) {
            throw new Error(result.error.message);
          }

          console.log(`✓ Email sent to ${user.email} (${user.userType})`);
          return { success: true, email: user.email };
        } catch (error) {
          console.error(`✗ Failed to send to ${user.email}:`, error.message);
          return { success: false, email: user.email, error: error.message };
        }
      });

      // Wait for all emails in batch to complete
      const batchResults = await Promise.all(batchPromises);

      // Count successes and failures
      batchResults.forEach(result => {
        if (result.success) {
          successCount++;
        } else {
          failedCount++;
          errors.push({ email: result.email, error: result.error });
        }
      });

      // Add delay between batches to avoid rate limiting
      if (i + BATCH_SIZE < usersWithEmail.length) {
        console.log(`Waiting ${BATCH_DELAY_MS}ms before next batch...`);
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }

    // Update lastNewsletterSent for all users who received the email
    const now = new Date();
    await prisma.user.updateMany({
      where: {
        id: {
          in: usersWithEmail.map(u => u.id)
        }
      },
      data: {
        lastNewsletterSent: now
      }
    });

    console.log(`Newsletter send complete: ${successCount} successful, ${failedCount} failed`);

    return {
      success: successCount,
      failed: failedCount,
      total: totalUsers,
      errors: errors
    };
  } catch (error) {
    console.error('Error in sendToAllUsers:', error);
    throw new Error(`Failed to send newsletter: ${error.message}`);
  }
}

/**
 * Unsubscribe a user from the newsletter
 * @param {string} email - User's email address
 * @returns {Promise<{success: boolean, message: string}>}
 */
async function unsubscribeUser(email) {
  try {
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return {
        success: false,
        message: 'User not found'
      };
    }

    await prisma.user.update({
      where: { email },
      data: {
        emailSubscribed: false,
        emailUnsubscribedAt: new Date()
      }
    });

    console.log(`User ${email} unsubscribed from newsletter`);
    return {
      success: true,
      message: 'Successfully unsubscribed from newsletter'
    };
  } catch (error) {
    console.error('Error unsubscribing user:', error);
    throw new Error(`Failed to unsubscribe: ${error.message}`);
  }
}

/**
 * Send a single email to a user
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject line
 * @param {string} htmlContent - HTML content of the email
 * @returns {Promise<{success: boolean, error?: string}>}
 */
async function sendSingleEmail(to, subject, htmlContent) {
  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject: subject,
      html: htmlContent
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    console.log(`✓ Email sent to ${to}`);
    return { success: true };
  } catch (error) {
    console.error(`✗ Failed to send email to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Check if user should receive emails
 * @param {number} userId - User ID to check
 * @returns {Promise<{canSend: boolean, email?: string, fullName?: string}>}
 */
async function canSendEmailToUser(userId) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        fullName: true,
        emailSubscribed: true
      }
    });

    if (!user) {
      return { canSend: false };
    }

    // Check if user has valid email and is not unsubscribed
    if (!user.email || user.email === '' || user.emailSubscribed === false) {
      return { canSend: false };
    }

    return {
      canSend: true,
      email: user.email,
      fullName: user.fullName
    };
  } catch (error) {
    console.error('Error checking user email permissions:', error);
    return { canSend: false };
  }
}

/**
 * Create KRE8 email template wrapper
 * @param {string} content - Main email content
 * @param {string} recipientName - Recipient's name for personalization
 * @returns {string} Complete HTML email with KRE8 branding
 */
function createKRE8EmailTemplate(content, recipientName = '') {
  const greeting = recipientName ? `Hi ${recipientName},` : 'Hello,';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>KRE8 Notification</title>
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background-color: #f9fbf9;
          margin: 0;
          padding: 20px;
          color: #1a1a1a;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .header {
          background: linear-gradient(135deg, #00b36b 0%, #008f56 100%);
          padding: 30px;
          text-align: center;
        }
        .header h1 {
          color: #ffffff;
          margin: 0;
          font-size: 28px;
          font-weight: 700;
        }
        .content {
          padding: 30px;
        }
        .greeting {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 20px;
          color: #1a1a1a;
        }
        .message-body {
          line-height: 1.6;
          color: #444444;
          margin-bottom: 20px;
        }
        .button {
          display: inline-block;
          background-color: #00b36b;
          color: #ffffff;
          padding: 12px 24px;
          text-decoration: none;
          border-radius: 8px;
          font-weight: 600;
          margin: 20px 0;
        }
        .button:hover {
          background-color: #008f56;
        }
        .info-box {
          background-color: #f0f2f0;
          border-left: 4px solid #00b36b;
          padding: 15px;
          margin: 20px 0;
          border-radius: 4px;
        }
        .footer {
          background-color: #f9fbf9;
          padding: 20px;
          text-align: center;
          border-top: 1px solid #e0e0e0;
        }
        .footer p {
          margin: 5px 0;
          color: #666666;
          font-size: 12px;
        }
        .footer a {
          color: #00b36b;
          text-decoration: none;
        }
        @media only screen and (max-width: 600px) {
          .container {
            width: 100%;
            border-radius: 0;
          }
          .header {
            padding: 20px;
          }
          .header h1 {
            font-size: 24px;
          }
          .content {
            padding: 20px;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>KRE8</h1>
        </div>
        <div class="content">
          <p class="greeting">${greeting}</p>
          <div class="message-body">
            ${content}
          </div>
        </div>
        <div class="footer">
          <p>© 2024 KRE8. All rights reserved.</p>
          <p>You received this email because you have a KRE8 account.</p>
          <p>
            <a href="https://kre8.ng/settings">Manage your email preferences</a>
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Send new application email to gig creator
 * @param {Object} application - Application object with gig and applicant details
 * @returns {Promise<{success: boolean, error?: string}>}
 */
async function sendNewApplicationEmail(application) {
  try {
    const gigCreator = await canSendEmailToUser(application.gig.createdById);
    if (!gigCreator.canSend) {
      return { success: false, error: 'User cannot receive emails' };
    }

    const coverLetterPreview = application.message 
      ? application.message.substring(0, 150) + (application.message.length > 150 ? '...' : '')
      : 'No cover letter provided';

    const proposedRate = application.proposedRate ? `₦${application.proposedRate}` : 'Not specified';

    const content = `
      <p>You have received a new application for your gig!</p>
      
      <div class="info-box">
        <strong>Gig:</strong> ${application.gig.title}<br>
        <strong>Applicant:</strong> ${application.applicant.fullName}<br>
        <strong>Proposed Rate:</strong> ${proposedRate}
      </div>
      
      <p><strong>Cover Letter:</strong></p>
      <p style="font-style: italic; color: #666;">"${coverLetterPreview}"</p>
      
      <p>
        <a href="https://kre8.ng/gig/${application.gigId}/applications" class="button">
          View Application
        </a>
      </p>
      
      <p>Log in to your KRE8 dashboard to review this application and accept or reject it.</p>
    `;

    const html = createKRE8EmailTemplate(content, gigCreator.fullName);
    return await sendSingleEmail(gigCreator.email, `New application for ${application.gig.title}`, html);
  } catch (error) {
    console.error('Error sending new application email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send application accepted email to applicant
 * @param {Object} application - Application object with gig and applicant details
 * @returns {Promise<{success: boolean, error?: string}>}
 */
async function sendApplicationAcceptedEmail(application) {
  try {
    const applicant = await canSendEmailToUser(application.applicantId);
    if (!applicant.canSend) {
      return { success: false, error: 'User cannot receive emails' };
    }

    const companyName = getCompanyName(application.gig);
    
    const content = `
      <p>Great news! Your application has been accepted!</p>
      
      <div class="info-box">
        <strong>Gig:</strong> ${application.gig.title}<br>
        <strong>Company:</strong> ${companyName}
      </div>
      
      <p>The employer has reviewed your application and would like to move forward with you.</p>
      
      <p>
        <a href="https://kre8.ng/gig/${application.gigId}" class="button">
          View Gig Details
        </a>
      </p>
      
      <p>Next steps:</p>
      <ul>
        <li>Check your messages for communication from the employer</li>
        <li>Be ready to discuss project details and timeline</li>
        <li>Prepare any portfolio or work samples they might request</li>
      </ul>
      
      <p>Thank you for being part of the KRE8 community!</p>
    `;

    const html = createKRE8EmailTemplate(content, applicant.fullName);
    return await sendSingleEmail(applicant.email, `Your application for ${application.gig.title} was accepted`, html);
  } catch (error) {
    console.error('Error sending application accepted email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send application rejected email to applicant
 * @param {Object} application - Application object with gig and applicant details
 * @returns {Promise<{success: boolean, error?: string}>}
 */
async function sendApplicationRejectedEmail(application) {
  try {
    const applicant = await canSendEmailToUser(application.applicantId);
    if (!applicant.canSend) {
      return { success: false, error: 'User cannot receive emails' };
    }

    const content = `
      <p>We wanted to let you know about an update on your application.</p>
      
      <div class="info-box">
        <strong>Gig:</strong> ${application.gig.title}
      </div>
      
      <p>After careful consideration, the employer has decided to move forward with another candidate for this position.</p>
      
      <p>Please don't be discouraged! This is a normal part of the hiring process. Here are some tips:</p>
      <ul>
        <li>Keep applying to gigs that match your skills</li>
        <li>Consider updating your portfolio and profile</li>
        <li>Review and improve your cover letters</li>
      </ul>
      
      <p>
        <a href="https://kre8.ng/gigs" class="button">
          Browse More Gigs
        </a>
      </p>
      
      <p>Thank you for your interest in this opportunity. We hope to see you succeed on KRE8!</p>
    `;

    const html = createKRE8EmailTemplate(content, applicant.fullName);
    return await sendSingleEmail(applicant.email, `Update on your application for ${application.gig.title}`, html);
  } catch (error) {
    console.error('Error sending application rejected email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get company name from gig object with proper fallback logic
 * @param {Object} gig - Gig object with createdBy relation
 * @returns {string} Company name
 */
function getCompanyName(gig) {
  return gig.companyName || 
         gig.createdBy?.company?.companyName || 
         gig.createdBy?.fullName || 
         'A company';
}

/**
 * Send contact intent email to applicant
 * @param {number} applicantId - ID of the applicant
 * @param {string} companyName - Name of the company
 * @param {string} contactMethod - Method of contact (email or phone)
 * @returns {Promise<{success: boolean, error?: string}>}
 */
async function sendContactIntentEmail(applicantId, companyName, contactMethod) {
  try {
    const applicant = await canSendEmailToUser(applicantId);
    if (!applicant.canSend) {
      return { success: false, error: 'User cannot receive emails' };
    }

    const content = `
      <p>Exciting news! A company is interested in connecting with you.</p>
      
      <div class="info-box">
        <strong>Company:</strong> ${companyName}<br>
        <strong>Contact Method:</strong> ${contactMethod}
      </div>
      
      <p>${companyName} has viewed your profile and is about to reach out to you via ${contactMethod}. Keep an eye on your ${contactMethod === 'email' ? 'inbox' : 'phone'}!</p>
      
      <p>This is a great opportunity. When they contact you:</p>
      <ul>
        <li>Respond promptly and professionally</li>
        <li>Be prepared to discuss your experience and skills</li>
        <li>Have your portfolio and work samples ready</li>
        <li>Ask clarifying questions about the project</li>
      </ul>
      
      <p>
        <a href="https://kre8.ng/profile" class="button">
          View Your Profile
        </a>
      </p>
      
      <p>Good luck with your opportunity!</p>
    `;

    const html = createKRE8EmailTemplate(content, applicant.fullName);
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
  sendNewApplicationEmail,
  sendApplicationAcceptedEmail,
  sendApplicationRejectedEmail,
  sendContactIntentEmail
};
