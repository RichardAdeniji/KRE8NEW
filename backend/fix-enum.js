const { PrismaClient } = require('@prisma/client');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function fixUserTypeEnum() {
  if (!process.env.DATABASE_URL) {
    console.error('❌ Error: DATABASE_URL is not defined in .env file');
    console.log('Current directory:', __dirname);
    process.exit(1);
  }

  const prisma = new PrismaClient({
    log: ['error', 'warn'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  const MAX_RETRIES = 5;
  let retryCount = 0;

  console.log('🔍 Checking connection to Render database...');
  console.log(`📡 URL: ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}`);

  while (retryCount < MAX_RETRIES) {
    try {
      console.log(`🔄 [Attempt ${retryCount + 1}/${MAX_RETRIES}] Connecting...`);
      
      // Connect to database
      await prisma.$connect();
      console.log('✅ Connected successfully!');

      // 1. Create the enum type if it doesn't exist
      console.log('🔄 Creating UserType enum...');
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'UserType') THEN
            CREATE TYPE "UserType" AS ENUM ('freelancer', 'company', 'admin', 'super_admin', 'professional', 'client');
          END IF;
        END $$;
      `);
      console.log('✅ UserType enum verified');

      // 2. Alter the column to use the enum type
      console.log('🔄 Synchronizing column types...');
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'users' AND column_name = 'userType' AND data_type = 'text'
          ) THEN
            ALTER TABLE "users" ALTER COLUMN "userType" TYPE "UserType" USING "userType"::"UserType";
            RAISE NOTICE 'Altered column users.userType to UserType enum';
          END IF;
        END $$;
      `);
      console.log('✅ Database schema synchronized');

      console.log('🎉 Fix completed successfully!');
      break; 

    } catch (error) {
      retryCount++;
      console.error(`❌ Connection failed: ${error.message}`);
      
      if (error.message.includes('closed the connection') || error.message.includes('P1017')) {
        console.log('⚠️  The Render server is rejecting the connection.');
        console.log('👉 Possible reasons:');
        console.log('   1. Your local IP address is not in Render\'s "Access Control" allowlist.');
        console.log('   2. The Render database is currently sleeping or in a suspended state.');
        console.log('   3. The "External Database URL" is different from the one in your .env.');
      }

      if (retryCount >= MAX_RETRIES) {
        console.error('🚫 Max retries reached.');
        process.exit(1);
      }
      
      console.log('🔄 Retrying in 5 seconds...');
      await new Promise(resolve => setTimeout(resolve, 5000));
    } finally {
      await prisma.$disconnect();
    }
  }
}

fixUserTypeEnum().catch(err => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
