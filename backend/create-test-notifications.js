const { PrismaClient } = require('@prisma/client');
const { createNotification } = require('./models/Notification');

const prisma = new PrismaClient();

async function createTestNotifications() {
  try {
    // Get a test user
    const user = await prisma.user.findFirst({
      where: { email: 'test@example.com' }
    });

    if (!user) {
      console.log('No test user found. Please create a test user first.');
      return;
    }

    console.log('Creating test notifications for user:', user.email);

    // Create test notifications
    const notifications = [
      {
        userId: user.id,
        type: 'new_application',
        title: 'New Application Received! 📝',
        message: 'John Doe applied to your gig "Logo Design Project"',
        action: '/gig/1/applications',
        metadata: {
          gigId: '1',
          gigTitle: 'Logo Design Project',
          applicationId: '1',
          applicantName: 'John Doe'
        }
      },
      {
        userId: user.id,
        type: 'application_accepted',
        title: 'Application Accepted! 🎉',
        message: 'Your application for "Web Development" has been accepted!',
        action: '/messages',
        metadata: {
          gigId: '2',
          gigTitle: 'Web Development',
          applicationId: '2'
        }
      },
      {
        userId: user.id,
        type: 'new_message',
        title: 'New Message',
        message: 'Sarah sent you a message about your gig',
        action: '/profile?tab=messages',
        metadata: {
          conversationId: '1',
          messageId: '1',
          senderName: 'Sarah'
        }
      },
      {
        userId: user.id,
        type: 'info',
        title: 'Profile Viewed',
        message: 'Your profile was viewed by 5 potential clients today',
        action: '/profile',
        metadata: {
          viewCount: 5
        }
      }
    ];

    for (const notifData of notifications) {
      const result = await createNotification(notifData);
      if (result.success) {
        console.log(`✅ Created: ${result.notification.title}`);
      } else {
        console.log(`❌ Failed to create: ${result.error}`);
      }
    }

    console.log('\nTest notifications created successfully!');
    console.log('You can now see them in the notification dropdown on the frontend.');

  } catch (error) {
    console.error('Error creating test notifications:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestNotifications();
