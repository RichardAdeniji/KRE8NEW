const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function initNewDatabase() {
  try {
    console.log('🆕 Initializing new KRE8 database...');
    
    // Connect to database
    await prisma.$connect();
    console.log('✅ Connected to new PostgreSQL database');
    
    // Test basic connection
    const userCount = await prisma.user.count();
    console.log(`📊 Database ready - ${userCount} users found`);
    
    // Create admin user if none exists
    const adminExists = await prisma.user.findFirst({
      where: { role: 'admin' }
    });
    
    if (!adminExists) {
      console.log('👑 Creating admin user...');
      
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
          secondarySkill: 'System Management',
          location: 'Lagos, Nigeria',
          bio: 'Platform administrator responsible for managing users, content, and platform operations.',
          agreeToTerms: true
        }
      });
      
      console.log('✅ Admin user created successfully');
      console.log('🔑 Admin Login Credentials:');
      console.log(`   Email: ${adminUser.email}`);
      console.log(`   Password: admin123`);
      console.log(`   Username: ${adminUser.username}`);
    } else {
      console.log('✅ Admin user already exists');
    }
    
    // Create a test user
    const testUserExists = await prisma.user.findFirst({
      where: { email: 'test@kre8.com' }
    });
    
    if (!testUserExists) {
      console.log('👤 Creating test user...');
      
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      const testUser = await prisma.user.create({
        data: {
          fullName: 'Test User',
          username: 'testuser',
          email: 'test@kre8.com',
          password: hashedPassword,
          userType: 'professional',
          role: 'user',
          status: 'active',
          profileComplete: true,
          primarySkill: 'Web Development',
          secondarySkill: 'JavaScript',
          location: 'Lagos, Nigeria',
          bio: 'Test user for development and testing purposes.',
          agreeToTerms: true
        }
      });
      
      console.log('✅ Test user created successfully');
      console.log('🔑 Test User Credentials:');
      console.log(`   Email: ${testUser.email}`);
      console.log(`   Password: password123`);
      console.log(`   Username: ${testUser.username}`);
    } else {
      console.log('✅ Test user already exists');
    }
    
    // Create a sample gig
    const gigExists = await prisma.gig.findFirst({
      where: { title: 'Sample Web Development Project' }
    });
    
    if (!gigExists && adminExists) {
      console.log('💼 Creating sample gig...');
      
      const sampleGig = await prisma.gig.create({
        data: {
          title: 'Sample Web Development Project',
          description: 'This is a sample gig created for testing purposes. Perfect for developers looking to showcase their skills.',
          category: 'web-development',
          price: 500.00,
          deliveryTime: 7,
          requirements: 'HTML, CSS, JavaScript, React',
          skills: 'Frontend Development, React, JavaScript',
          priceRange: '$400-$600',
          negotiable: true,
          location: 'Remote',
          workArrangement: 'Remote',
          status: 'active',
          createdById: adminExists.id
        }
      });
      
      console.log('✅ Sample gig created successfully');
    }
    
    console.log('\n🎉 New database initialization completed successfully!');
    console.log('\n📋 What was created:');
    console.log('   ✅ Database tables (via Prisma migrations)');
    console.log('   ✅ Admin user account');
    console.log('   ✅ Test user account');
    console.log('   ✅ Sample gig (if admin exists)');
    
    console.log('\n🚀 You can now:');
    console.log('   • Login to admin panel at /admin-auth');
    console.log('   • Login as regular user at /login');
    console.log('   • Test all authentication features');
    console.log('   • Use all admin management features');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    console.error('Full error details:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  initNewDatabase();
}

module.exports = { initNewDatabase };
