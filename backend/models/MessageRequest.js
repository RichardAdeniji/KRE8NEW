// Message Request Model
// For handling message requests like Instagram/TikTok

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Create a message request
const createMessageRequest = async (senderId, receiverId, message = null) => {
  try {
    // Check if request already exists
    const existingRequest = await prisma.messageRequest.findFirst({
      where: {
        senderId,
        receiverId,
        status: 'pending'
      }
    });

    if (existingRequest) {
      return { success: false, error: 'Message request already sent' };
    }

    // Check if conversation already exists
    const existingConversation = await prisma.conversation.findFirst({
      where: {
        participants: {
          every: {
            userId: {
              in: [senderId, receiverId]
            }
          }
        }
      }
    });

    if (existingConversation) {
      return { success: false, error: 'Conversation already exists' };
    }

    const messageRequest = await prisma.messageRequest.create({
      data: {
        senderId,
        receiverId,
        message: message || null
      },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            username: true,
            avatar: true,
            userType: true
          }
        },
        receiver: {
          select: {
            id: true,
            fullName: true,
            username: true
          }
        }
      }
    });

    return { success: true, messageRequest };
  } catch (error) {
    console.error('Error creating message request:', error);
    return { success: false, error: error.message };
  }
};

// Get message requests for a user
const getMessageRequests = async (userId, status = 'pending') => {
  try {
    const messageRequests = await prisma.messageRequest.findMany({
      where: {
        receiverId: userId,
        status: status
      },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            username: true,
            avatar: true,
            userType: true,
            bio: true,
            primarySkill: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return { success: true, messageRequests };
  } catch (error) {
    console.error('Error fetching message requests:', error);
    return { success: false, error: error.message };
  }
};

// Accept a message request
const acceptMessageRequest = async (requestId, receiverId) => {
  try {
    const messageRequest = await prisma.messageRequest.findFirst({
      where: {
        id: requestId,
        receiverId: receiverId,
        status: 'pending'
      },
      include: {
        sender: true
      }
    });

    if (!messageRequest) {
      return { success: false, error: 'Message request not found' };
    }

    // Update request status
    await prisma.messageRequest.update({
      where: { id: requestId },
      data: { status: 'accepted' }
    });

    // Create conversation
    const conversation = await prisma.conversation.create({
      data: {
        participants: {
          create: [
            { userId: messageRequest.senderId },
            { userId: messageRequest.receiverId }
          ]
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
        }
      }
    });

    return { success: true, conversation, messageRequest };
  } catch (error) {
    console.error('Error accepting message request:', error);
    return { success: false, error: error.message };
  }
};

// Decline a message request
const declineMessageRequest = async (requestId, receiverId) => {
  try {
    const messageRequest = await prisma.messageRequest.findFirst({
      where: {
        id: requestId,
        receiverId: receiverId,
        status: 'pending'
      }
    });

    if (!messageRequest) {
      return { success: false, error: 'Message request not found' };
    }

    await prisma.messageRequest.update({
      where: { id: requestId },
      data: { status: 'declined' }
    });

    return { success: true, messageRequest };
  } catch (error) {
    console.error('Error declining message request:', error);
    return { success: false, error: error.message };
  }
};

// Get message request count
const getMessageRequestCount = async (userId, status = 'pending') => {
  try {
    const count = await prisma.messageRequest.count({
      where: {
        receiverId: userId,
        status: status
      }
    });

    return { success: true, count };
  } catch (error) {
    console.error('Error getting message request count:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  createMessageRequest,
  getMessageRequests,
  acceptMessageRequest,
  declineMessageRequest,
  getMessageRequestCount
};
