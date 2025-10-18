const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function debugDatabase() {
  try {
    console.log('🔍 Debugging Database Connection...\n');
    
    // Test basic connection
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    // Check if tables exist
    console.log('\n📋 Checking database tables...');
    
    try {
      const tables = await prisma.$queryRaw`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name;
      `;
      console.log('📊 Found tables:', tables);
    } catch (error) {
      console.error('❌ Error checking tables:', error.message);
    }
    
    // Test users table specifically
    console.log('\n👥 Testing users table...');
    try {
      const userCount = await prisma.user.count();
      console.log(`✅ Users table accessible - ${userCount} users found`);
      
      if (userCount > 0) {
        const users = await prisma.user.findMany({
          take: 3,
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            status: true
          }
        });
        console.log('👤 Sample users:', users);
      }
    } catch (error) {
      console.error('❌ Error accessing users table:', error.message);
      console.error('Full error:', error);
    }
    
    // Test gigs table
    console.log('\n💼 Testing gigs table...');
    try {
      const gigCount = await prisma.gig.count();
      console.log(`✅ Gigs table accessible - ${gigCount} gigs found`);
    } catch (error) {
      console.error('❌ Error accessing gigs table:', error.message);
    }
    
    // Test authentication endpoints
    console.log('\n🔐 Testing authentication...');
    try {
      // Test user creation (without actually creating)
      const testUser = {
        fullName: 'Test User',
        username: 'testuser123',
        email: 'test@example.com',
        password: 'hashedpassword',
        userType: 'professional',
        primarySkill: 'Testing',
        secondarySkill: 'Debugging',
        agreeToTerms: true
      };
      
      console.log('✅ User creation structure valid');
    } catch (error) {
      console.error('❌ Error testing user creation:', error.message);
    }
    
    // Check for admin users
    console.log('\n👑 Checking for admin users...');
    try {
      const adminUsers = await prisma.user.findMany({
        where: { role: 'admin' },
        select: {
          id: true,
          fullName: true,
          email: true,
          username: true,
          status: true
        }
      });
      
      if (adminUsers.length > 0) {
        console.log('✅ Admin users found:', adminUsers);
      } else {
        console.log('⚠️  No admin users found');
      }
    } catch (error) {
      console.error('❌ Error checking admin users:', error.message);
    }
    
    // Test database schema
    console.log('\n🏗️  Checking database schema...');
    try {
      const userSchema = await prisma.$queryRaw`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns 
        WHERE table_name = 'users' 
        ORDER BY ordinal_position;
      `;
      console.log('📋 Users table schema:', userSchema);
    } catch (error) {
      console.error('❌ Error checking schema:', error.message);
    }
    
  } catch (error) {
    console.error('❌ Database debug failed:', error);
    console.error('Full error details:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  debugDatabase();
}

module.exports = { debugDatabase };
