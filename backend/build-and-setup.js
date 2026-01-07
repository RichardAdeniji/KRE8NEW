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
      
      // Don't auto-create admin or test users in production
      // Users should be created manually through proper setup process
      console.log('📝 Admin and test user creation skipped - must be created manually');
      
      // Create a sample gig
      const gigExists = await prisma.gig.findFirst({
        where: { title: 'Sample Web Development Project' }
      });
      
      if (!gigExists) {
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
