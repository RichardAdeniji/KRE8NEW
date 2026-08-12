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

module.exports = {
  sendToAllUsers,
  unsubscribeUser
};
