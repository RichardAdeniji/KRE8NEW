const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Create a conversation
const createConversation = async (participantIds, gigId = null) => {
  try {
    // Check if conversation already exists between these users
    if (participantIds.length === 2) {
      const existingConversation = await prisma.conversation.findFirst({
        where: {
          gigId: gigId || null,
          participants: {
            every: {
              userId: {
                in: participantIds
              }
            }
          }
        },
        include: {
          participants: true
        }
      });

      if (existingConversation && existingConversation.participants.length === 2) {
        return { success: true, conversation: existingConversation };
      }
    }

    const conversation = await prisma.conversation.create({
      data: {
        gigId,
        participants: {
          create: participantIds.map(userId => ({
            userId
          }))
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                username: true,
                userType: true
              }
            }
          }
        },
        gig: {
          select: {
            id: true,
            title: true,
            category: true
          }
        }
      }
    });

    return { success: true, conversation };
  } catch (error) {
    console.error('Error creating conversation:', error);
    return { success: false, error: error.message };
  }
};

// Get conversations for a user
const getUserConversations = async (userId) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                username: true,
                userType: true
              }
            }
          }
        },
        gig: {
          select: {
            id: true,
            title: true,
            category: true
          }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                fullName: true,
                username: true
              }
            }
          }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    return { success: true, conversations };
  } catch (error) {
    console.error('Error fetching user conversations:', error);
    return { success: false, error: error.message };
  }
};

// Get conversation by ID
const getConversationById = async (conversationId, userId) => {
  try {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                username: true,
                userType: true
              }
            }
          }
        },
        gig: {
          select: {
            id: true,
            title: true,
            category: true,
            price: true
          }
        }
      }
    });

    if (!conversation) {
      return { success: false, error: 'Conversation not found or unauthorized' };
    }

    return { success: true, conversation };
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return { success: false, error: error.message };
  }
};

// Get messages for a conversation
const getConversationMessages = async (conversationId, userId, page = 1, limit = 50) => {
  try {
    // Verify user has access to conversation
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId
          }
        }
      }
    });

    if (!conversation) {
      return { success: false, error: 'Conversation not found or unauthorized' };
    }

    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { conversationId },
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              username: true,
              userType: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.message.count({ where: { conversationId } })
    ]);

    // Mark messages as read for this user
    await prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        read: false
      },
      data: { read: true }
    });

    // Update user's last read time
    await prisma.conversationParticipant.updateMany({
      where: {
        conversationId,
        userId
      },
      data: {
        lastReadAt: new Date()
      }
    });

    return {
      success: true,
      messages: messages.reverse(), // Return in chronological order
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    };
  } catch (error) {
    console.error('Error fetching conversation messages:', error);
    return { success: false, error: error.message };
  }
};

// Send a message
const sendMessage = async (conversationId, senderId, content, messageType = 'text') => {
  try {
    // Verify user has access to conversation and get full conversation data
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId: senderId
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                username: true,
                userType: true
              }
            }
          }
        },
        gig: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    if (!conversation) {
      return { success: false, error: 'Conversation not found or unauthorized' };
    }

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId,
        content,
        messageType
      },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            username: true,
            userType: true
          }
        }
      }
    });

    // Update conversation's updatedAt timestamp
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    });

    // Create notifications for other participants
    const { createNewMessageNotification } = require('./Notification');
    const otherParticipants = conversation.participants.filter(p => p.userId !== senderId);
    
    for (const participant of otherParticipants) {
      try {
        await createNewMessageNotification(message, conversation, participant.userId);
      } catch (notificationError) {
        console.error('Error creating message notification:', notificationError);
        // Don't fail the message sending if notification fails
      }
    }

    return { success: true, message };
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false, error: error.message };
  }
};

// Get unread message count for a user
const getUnreadMessageCount = async (userId) => {
  try {
    const count = await prisma.message.count({
      where: {
        conversation: {
          participants: {
            some: {
              userId
            }
          }
        },
        senderId: { not: userId },
        read: false
      }
    });

    return { success: true, count };
  } catch (error) {
    console.error('Error getting unread message count:', error);
    return { success: false, error: error.message };
  }
};

// Create conversation for gig application
const createGigConversation = async (gigId, applicantId, gigCreatorId) => {
  try {
    const conversation = await createConversation([applicantId, gigCreatorId], gigId);
    
    if (conversation.success) {
      // Send initial message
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
  createGigConversation
};
