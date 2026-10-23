const { prisma } = require('../lib/prisma');
const { withRlsContext, serviceAdminContext } = require('../lib/rls');

const createConversation = async (participantIds, gigId = null) => {
  try {
    // Creating participants for multiple users needs elevated context
    return await withRlsContext(prisma, serviceAdminContext(), async (tx) => {
      if (participantIds.length === 2) {
        const existingConversation = await tx.conversation.findFirst({
          where: {
            gigId: gigId || null,
            participants: {
              every: {
                userId: {
                  in: participantIds,
                },
              },
            },
          },
          include: {
            participants: true,
          },
        });

        if (existingConversation && existingConversation.participants.length === 2) {
          return { success: true, conversation: existingConversation };
        }
      }

      const conversation = await tx.conversation.create({
        data: {
          gigId,
          participants: {
            create: participantIds.map((userId) => ({
              userId,
            })),
          },
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  username: true,
                  userType: true,
                },
              },
            },
          },
          gig: {
            select: {
              id: true,
              title: true,
              category: true,
            },
          },
        },
      });

      return { success: true, conversation };
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    return { success: false, error: error.message };
  }
};

const getUserConversations = async (userId) => {
  try {
    const conversations = await withRlsContext(
      prisma,
      { userId, role: 'user' },
      (tx) =>
        tx.conversation.findMany({
          where: {
            participants: {
              some: {
                userId,
              },
            },
          },
          include: {
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    username: true,
                    userType: true,
                  },
                },
              },
            },
            gig: {
              select: {
                id: true,
                title: true,
                category: true,
              },
            },
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              include: {
                sender: {
                  select: {
                    id: true,
                    fullName: true,
                    username: true,
                  },
                },
              },
            },
          },
          orderBy: { updatedAt: 'desc' },
        })
    );

    return { success: true, conversations };
  } catch (error) {
    console.error('Error fetching user conversations:', error);
    return { success: false, error: error.message };
  }
};

const getConversationById = async (conversationId, userId) => {
  try {
    const conversation = await withRlsContext(
      prisma,
      { userId, role: 'user' },
      (tx) =>
        tx.conversation.findFirst({
          where: {
            id: conversationId,
            participants: {
              some: {
                userId,
              },
            },
          },
          include: {
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    username: true,
                    userType: true,
                  },
                },
              },
            },
            gig: {
              select: {
                id: true,
                title: true,
                category: true,
                price: true,
              },
            },
          },
        })
    );

    if (!conversation) {
      return { success: false, error: 'Conversation not found or unauthorized' };
    }

    return { success: true, conversation };
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return { success: false, error: error.message };
  }
};

const getConversationMessages = async (conversationId, userId, page = 1, limit = 50) => {
  try {
    return await withRlsContext(prisma, { userId, role: 'user' }, async (tx) => {
      const conversation = await tx.conversation.findFirst({
        where: {
          id: conversationId,
          participants: {
            some: {
              userId,
            },
          },
        },
      });

      if (!conversation) {
        return { success: false, error: 'Conversation not found or unauthorized' };
      }

      const skip = (page - 1) * limit;

      const [messages, total] = await Promise.all([
        tx.message.findMany({
          where: { conversationId },
          include: {
            sender: {
              select: {
                id: true,
                fullName: true,
                username: true,
                userType: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        tx.message.count({ where: { conversationId } }),
      ]);

      await tx.message.updateMany({
        where: {
          conversationId,
          senderId: { not: userId },
          read: false,
        },
        data: { read: true },
      });

      await tx.conversationParticipant.updateMany({
        where: {
          conversationId,
          userId,
        },
        data: {
          lastReadAt: new Date(),
        },
      });

      return {
        success: true,
        messages: messages.reverse(),
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      };
    });
  } catch (error) {
    console.error('Error fetching conversation messages:', error);
    return { success: false, error: error.message };
  }
};

const sendMessage = async (conversationId, senderId, content, messageType = 'text') => {
  try {
    return await withRlsContext(prisma, { userId: senderId, role: 'user' }, async (tx) => {
      const conversation = await tx.conversation.findFirst({
        where: {
          id: conversationId,
          participants: {
            some: {
              userId: senderId,
            },
          },
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  username: true,
                  userType: true,
                },
              },
            },
          },
          gig: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

      if (!conversation) {
        return { success: false, error: 'Conversation not found or unauthorized' };
      }

      const message = await tx.message.create({
        data: {
          conversationId,
          senderId,
          content,
          messageType,
        },
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              username: true,
              userType: true,
            },
          },
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      // Notifications for others use service admin inside createNotification
      const { createNewMessageNotification } = require('./Notification');
      const otherParticipants = conversation.participants.filter((p) => p.userId !== senderId);

      for (const participant of otherParticipants) {
        try {
          await createNewMessageNotification(message, conversation, participant.userId);
        } catch (notificationError) {
          console.error('Error creating message notification:', notificationError);
        }
      }

      return { success: true, message };
    });
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false, error: error.message };
  }
};

const getUnreadMessageCount = async (userId) => {
  try {
    const count = await withRlsContext(prisma, { userId, role: 'user' }, (tx) =>
      tx.message.count({
        where: {
          conversation: {
            participants: {
              some: {
                userId,
              },
            },
          },
          senderId: { not: userId },
          read: false,
        },
      })
    );

    return { success: true, count };
  } catch (error) {
    console.error('Error getting unread message count:', error);
    return { success: false, error: error.message };
  }
};

const createGigConversation = async (gigId, applicantId, gigCreatorId) => {
  try {
    const conversation = await createConversation([applicantId, gigCreatorId], gigId);

    if (conversation.success) {
      await sendMessage(
        conversation.conversation.id,
        applicantId,
        `Hi! I'm interested in working on your gig. Let's discuss the details.`,
        'text'
      );
    }

    return conversation;
  } catch (error) {
    console.error('Error creating gig conversation:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  createConversation,
  getUserConversations,
  getConversationById,
  getConversationMessages,
  sendMessage,
  getUnreadMessageCount,
  createGigConversation,
};
