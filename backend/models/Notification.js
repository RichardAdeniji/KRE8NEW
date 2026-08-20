const { PrismaClient } = require('@prisma/client');
const { 
  sendNewApplicationEmail, 
  sendApplicationAcceptedEmail, 
  sendApplicationRejectedEmail, 
  sendContactIntentEmail 
} = require('../services/emailService');
const prisma = new PrismaClient();

// Create a notification
const createNotification = async (notificationData) => {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: notificationData.userId,
        type: notificationData.type,
        title: notificationData.title,
        message: notificationData.message,
        action: notificationData.action || null,
        metadata: notificationData.metadata ? JSON.stringify(notificationData.metadata) : null
      }
    });
    return { success: true, notification };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { success: false, error: error.message };
  }
};

// Get notifications for a user
const getUserNotifications = async (userId, page = 1, limit = 20) => {
  try {
    const skip = (page - 1) * limit;
    
    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.notification.count({ where: { userId } })
    ]);

    return {
      success: true,
      notifications,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    };
  } catch (error) {
    console.error('Error fetching user notifications:', error);
    return { success: false, error: error.message };
  }
};

// Mark notification as read
const markNotificationAsRead = async (notificationId, userId) => {
  try {
    const notification = await prisma.notification.updateMany({
      where: { 
        id: notificationId,
        userId: userId // Ensure user can only mark their own notifications as read
      },
      data: { read: true }
    });
    
    if (notification.count === 0) {
      return { success: false, error: 'Notification not found or unauthorized' };
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { success: false, error: error.message };
  }
};

// Mark all notifications as read for a user
const markAllNotificationsAsRead = async (userId) => {
  try {
    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true }
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return { success: false, error: error.message };
  }
};

// Delete a notification
const deleteNotification = async (notificationId, userId) => {
  try {
    const notification = await prisma.notification.deleteMany({
      where: { 
        id: notificationId,
        userId: userId // Ensure user can only delete their own notifications
      }
    });
    
    if (notification.count === 0) {
      return { success: false, error: 'Notification not found or unauthorized' };
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting notification:', error);
    return { success: false, error: error.message };
  }
};

// Get unread notification count
const getUnreadNotificationCount = async (userId) => {
  try {
    const count = await prisma.notification.count({
      where: { userId, read: false }
    });
    
    return { success: true, count };
  } catch (error) {
    console.error('Error getting unread notification count:', error);
    return { success: false, error: error.message };
  }
};

// Create application accepted notification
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
        applicationId: application.id
      }
    });
    
    // Send email notification
    if (notification.success) {
      try {
        await sendApplicationAcceptedEmail(application);
      } catch (emailError) {
        console.error('Error sending application accepted email:', emailError);
        // Don't fail the notification if email fails
      }
    }
    
    return notification;
  } catch (error) {
    console.error('Error creating application accepted notification:', error);
    return { success: false, error: error.message };
  }
};

// Create application rejected notification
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
        applicationId: application.id
      }
    });
    
    // Send email notification
    if (notification.success) {
      try {
        await sendApplicationRejectedEmail(application);
      } catch (emailError) {
        console.error('Error sending application rejected email:', emailError);
        // Don't fail the notification if email fails
      }
    }
    
    return notification;
  } catch (error) {
    console.error('Error creating application rejected notification:', error);
    return { success: false, error: error.message };
  }
};

// Create new message notification
const createNewMessageNotification = async (message, conversation, recipientId) => {
  try {
    const senderName = message.sender.fullName || message.sender.username;
    const notification = await createNotification({
      userId: recipientId,
      type: 'new_message',
      title: `New message from ${senderName}`,
      message: message.content.length > 100 
        ? `${message.content.substring(0, 100)}...` 
        : message.content,
      action: `/profile?tab=messages`,
      metadata: {
        conversationId: conversation.id,
        messageId: message.id,
        senderId: message.senderId,
        senderName: senderName,
        gigId: conversation.gigId
      }
    });
    
    return notification;
  } catch (error) {
    console.error('Error creating new message notification:', error);
    return { success: false, error: error.message };
  }
};

// Create new application notification for gig creator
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
        applicantName: application.applicant.fullName
      }
    });
    
    // Send email notification to gig creator
    if (notification.success) {
      try {
        await sendNewApplicationEmail(application);
      } catch (emailError) {
        console.error('Error sending new application email:', emailError);
        // Don't fail the notification if email fails
      }
    }
    
    return notification;
  } catch (error) {
    console.error('Error creating new application notification:', error);
    return { success: false, error: error.message };
  }
};

// Create contact intent notification (when client views applicant contact details)
const createContactIntentNotification = async (applicantId, companyName, contactMethod) => {
  try {
    const notification = await createNotification({
      userId: applicantId,
      type: 'contact_intent',
      title: 'Company is interested in you! 🎯',
      message: `${companyName} is about to reach you via ${contactMethod}`,
      metadata: {
        companyName: companyName,
        contactMethod: contactMethod
      }
    });
    
    // Send email notification to applicant
    if (notification.success) {
      try {
        await sendContactIntentEmail(applicantId, companyName, contactMethod);
      } catch (emailError) {
        console.error('Error sending contact intent email:', emailError);
        // Don't fail the notification if email fails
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
  createContactIntentNotification
};
