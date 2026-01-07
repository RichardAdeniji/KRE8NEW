const { execSync } = require('child_process');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function buildAndSetup() {
  try {
    console.log('🚀 Starting build and database setup...');
    
    // Step 1: Generate Prisma client
    console.log('📦 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });
    console.log('✅ Prisma client generated');
    
    // Step 2: Push database schema
    console.log('🗄️  Pushing database schema...');
    execSync('npx prisma db push', { stdio: 'inherit' });
    console.log('✅ Database schema pushed');
    
    // Step 3: Initialize database with sample data
    console.log('🆕 Initializing database with sample data...');
    const prisma = new PrismaClient();
    
    try {
      await prisma.$connect();
      console.log('✅ Connected to database');
      
      // Check if admin user exists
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
            agreeToTerms: true,
            portfolioLinks: [] // Initialize with empty array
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
            agreeToTerms: true,
            portfolioLinks: [] // Initialize with empty array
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
      
      console.log('\n🎉 Database setup completed successfully!');
      
    } catch (dbError) {
      console.error('❌ Database setup error:', dbError);
      throw dbError;
    } finally {
      await prisma.$disconnect();
    }
    
    console.log('\n✅ Build and setup completed successfully!');
    console.log('🚀 Your application is ready to deploy!');
    
  } catch (error) {
    console.error('❌ Build and setup failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  buildAndSetup();
}

module.exports = { buildAndSetup };
