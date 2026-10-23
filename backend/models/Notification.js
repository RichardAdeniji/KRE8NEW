const {
  sendNewApplicationEmail,
  sendApplicationAcceptedEmail,
  sendApplicationRejectedEmail,
  sendContactIntentEmail,
} = require('../services/emailService');
const { prisma } = require('../lib/prisma');
const { withRlsContext, serviceAdminContext } = require('../lib/rls');

// Create a notification (system may target any user → service admin context)
const createNotification = async (notificationData) => {
  try {
    const notification = await withRlsContext(
      prisma,
      serviceAdminContext(),
      (tx) =>
        tx.notification.create({
          data: {
            userId: notificationData.userId,
            type: notificationData.type,
            title: notificationData.title,
            message: notificationData.message,
            action: notificationData.action || null,
            metadata: notificationData.metadata
              ? JSON.stringify(notificationData.metadata)
              : null,
          },
        })
    );
    return { success: true, notification };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { success: false, error: error.message };
  }
};

const getUserNotifications = async (userId, page = 1, limit = 20) => {
  try {
    const skip = (page - 1) * limit;

    return await withRlsContext(
      prisma,
      { userId, role: 'user' },
      async (tx) => {
        const [notifications, total] = await Promise.all([
          tx.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
          }),
          tx.notification.count({ where: { userId } }),
        ]);

        return {
          success: true,
          notifications,
          total,
          totalPages: Math.ceil(total / limit),
          currentPage: page,
        };
      }
    );
  } catch (error) {
    console.error('Error fetching user notifications:', error);
    return { success: false, error: error.message };
  }
};

const markNotificationAsRead = async (notificationId, userId) => {
  try {
    return await withRlsContext(
      prisma,
      { userId, role: 'user' },
      async (tx) => {
        const notification = await tx.notification.updateMany({
          where: {
            id: notificationId,
            userId,
          },
          data: { read: true },
        });

        if (notification.count === 0) {
          return { success: false, error: 'Notification not found or unauthorized' };
        }

        return { success: true };
      }
    );
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { success: false, error: error.message };
  }
};

const markAllNotificationsAsRead = async (userId) => {
  try {
    await withRlsContext(prisma, { userId, role: 'user' }, (tx) =>
      tx.notification.updateMany({
        where: { userId, read: false },
        data: { read: true },
      })
    );

    return { success: true };
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return { success: false, error: error.message };
  }
};

const deleteNotification = async (notificationId, userId) => {
  try {
    return await withRlsContext(
      prisma,
      { userId, role: 'user' },
      async (tx) => {
        const notification = await tx.notification.deleteMany({
          where: {
            id: notificationId,
            userId,
          },
        });

        if (notification.count === 0) {
          return { success: false, error: 'Notification not found or unauthorized' };
        }

        return { success: true };
      }
    );
  } catch (error) {
    console.error('Error deleting notification:', error);
    return { success: false, error: error.message };
  }
};

const getUnreadNotificationCount = async (userId) => {
  try {
    const count = await withRlsContext(
      prisma,
      { userId, role: 'user' },
      (tx) =>
        tx.notification.count({
          where: { userId, read: false },
        })
    );

    return { success: true, count };
  } catch (error) {
    console.error('Error getting unread notification count:', error);
    return { success: false, error: error.message };
  }
};

const createApplicationAcceptedNotification = async (application) => {
  try {
    const notification = await createNotification({
      userId: application.applicantId,
      type: 'application_accepted',
      title: 'Application Accepted! 🎉',
      message: `Your application for "${application.gig.title}" has been accepted!`,
      action: `/gig/${application.gigId}`,
      metadata: {
        gigId: application.gigId,
        gigTitle: application.gig.title,
        applicationId: application.id,
      },
    });

    if (notification.success) {
      try {
        await sendApplicationAcceptedEmail(application);
      } catch (emailError) {
        console.error('Error sending application accepted email:', emailError);
      }
    }

    return notification;
  } catch (error) {
    console.error('Error creating application accepted notification:', error);
    return { success: false, error: error.message };
  }
};

const createApplicationRejectedNotification = async (application) => {
  try {
    const notification = await createNotification({
      userId: application.applicantId,
      type: 'application_rejected',
      title: 'Application Update',
      message: `Your application for "${application.gig.title}" was not selected this time.`,
      action: `/gig/${application.gigId}`,
      metadata: {
        gigId: application.gigId,
        gigTitle: application.gig.title,
        applicationId: application.id,
      },
    });

    if (notification.success) {
      try {
        await sendApplicationRejectedEmail(application);
      } catch (emailError) {
        console.error('Error sending application rejected email:', emailError);
      }
    }

    return notification;
  } catch (error) {
    console.error('Error creating application rejected notification:', error);
    return { success: false, error: error.message };
  }
};

const createNewMessageNotification = async (message, conversation, recipientId) => {
  try {
    const senderName = message.sender.fullName || message.sender.username;
    const notification = await createNotification({
      userId: recipientId,
      type: 'new_message',
      title: `New message from ${senderName}`,
      message:
        message.content.length > 100
          ? `${message.content.substring(0, 100)}...`
          : message.content,
      action: `/profile?tab=messages`,
      metadata: {
        conversationId: conversation.id,
        messageId: message.id,
        senderId: message.senderId,
        senderName: senderName,
        gigId: conversation.gigId,
      },
    });

    return notification;
  } catch (error) {
    console.error('Error creating new message notification:', error);
    return { success: false, error: error.message };
  }
};

const createNewApplicationNotification = async (application) => {
  try {
    const notification = await createNotification({
      userId: application.gig.createdById,
      type: 'new_application',
      title: 'New Application Received! 📝',
      message: `${application.applicant.fullName} applied to your gig "${application.gig.title}"`,
      action: `/gig/${application.gigId}/applications`,
      metadata: {
        gigId: application.gigId,
        gigTitle: application.gig.title,
        applicationId: application.id,
        applicantId: application.applicantId,
        applicantName: application.applicant.fullName,
      },
    });

    if (notification.success) {
      try {
        await sendNewApplicationEmail(application);
      } catch (emailError) {
        console.error('Error sending new application email:', emailError);
      }
    }

    return notification;
  } catch (error) {
    console.error('Error creating new application notification:', error);
    return { success: false, error: error.message };
  }
};

const createContactIntentNotification = async (applicantId, companyName, contactMethod) => {
  try {
    const notification = await createNotification({
      userId: applicantId,
      type: 'contact_intent',
      title: 'Company is interested in you! 🎯',
      message: `${companyName} is about to reach you via ${contactMethod}`,
      metadata: {
        companyName: companyName,
        contactMethod: contactMethod,
      },
    });

    if (notification.success) {
      try {
        await sendContactIntentEmail(applicantId, companyName, contactMethod);
      } catch (emailError) {
        console.error('Error sending contact intent email:', emailError);
      }
    }

    return notification;
  } catch (error) {
    console.error('Error creating contact intent notification:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  createNotification,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getUnreadNotificationCount,
  createApplicationAcceptedNotification,
  createApplicationRejectedNotification,
  createNewMessageNotification,
  createNewApplicationNotification,
  createContactIntentNotification,
};
