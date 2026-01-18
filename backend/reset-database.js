const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function resetDatabase() {
  try {
    console.log('🔄 Resetting KRE8 database...');
    
    // Connect to database
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL database');
    
    // Get all table names
    const tables = await prisma.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
    
    console.log(`📋 Found ${tables.length} tables to reset`);
    
    // Drop all tables in correct order (handle foreign key constraints)
    const tableNames = tables.map(t => t.tablename);
    
    // Drop tables in reverse dependency order
    const dropOrder = [
      'messages',
      'conversation_participants', 
      'conversations',
      'reports',
      'notifications',
      'saved_gigs',
      'gig_applications',
      'gigs',
      'users'
    ];
    
    for (const tableName of dropOrder) {
      if (tableNames.includes(tableName)) {
        try {
          await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "${tableName}" CASCADE`);
          console.log(`✅ Dropped table: ${tableName}`);
        } catch (error) {
          console.log(`⚠️  Could not drop table ${tableName}: ${error.message}`);
        }
      }
    }
    
    // Run migration to recreate tables
    console.log('🔄 Running database migration...');
    const { execSync } = require('child_process');
    execSync('npx prisma migrate deploy', { stdio: 'inherit', cwd: process.cwd() });
    
    console.log('✅ Database migration completed');
    
    // Generate Prisma client
    execSync('npx prisma generate', { stdio: 'inherit', cwd: process.cwd() });
    
    console.log('✅ Prisma client generated');
    
    // Verify database is empty
    const userCount = await prisma.user.count();
    console.log(`📊 Database reset complete. Users count: ${userCount}`);
    
    console.log('\n🎉 Database has been successfully reset!');
    
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  resetDatabase();
}

module.exports = { resetDatabase };
