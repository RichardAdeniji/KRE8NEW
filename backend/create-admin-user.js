const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createAdminUser() {
  try {
    console.log('Creating admin user...');

    // Check if admin user already exists
    const existingAdmin = await prisma.user.findFirst({
      where: {
        OR: [
          { email: 'admin@kre8.com' },
          { username: 'admin' }
        ]
      }
    });

    if (existingAdmin) {
      console.log('Admin user already exists. Updating to admin role...');
      
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: {
          role: 'admin',
          status: 'active',
          userType: 'professional',
          profileComplete: true
        }
      });
      
      console.log('✅ Admin user updated successfully!');
      console.log('Email: admin@kre8.com');
      console.log('Username: admin');
      console.log('Role: admin');
      return;
    }

    // Create new admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);

    const adminUser = await prisma.user.create({
      data: {
        fullName: 'Admin User',
        username: 'admin',
        email: 'admin@kre8.com',
        password: hashedPassword,
        userType: 'professional',
        role: 'admin',
        status: 'active',
        profileComplete: true,
        primarySkill: 'Platform Administration',
        secondarySkill: 'User Management',
        location: 'Lagos, Nigeria',
        bio: 'Platform administrator responsible for managing users, content, and platform operations.',
        agreeToTerms: true
      }
    });

    console.log('✅ Admin user created successfully!');
    console.log('Email: admin@kre8.com');
    console.log('Username: admin');
    console.log('Password: admin123');
    console.log('Role: admin');
    console.log('User ID:', adminUser.id);

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdminUser();
