const { PrismaClient } = require('@prisma/client');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function fixUserTypeEnum() {
  if (!process.env.DATABASE_URL) {
    console.log('⚠️  DATABASE_URL is not defined. Skipping enum fix.');
    console.log('💡 This script is optional and should be run manually if needed.');
    return;
  }

  // Check if this is PostgreSQL
  if (!process.env.DATABASE_URL.startsWith('postgresql')) {
    console.log('⚠️  This script only works with PostgreSQL databases.');
    console.log('💡 Current DATABASE_URL is not PostgreSQL. Skipping enum fix.');
    return;
  }

  const prisma = new PrismaClient({
    log: ['error', 'warn'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking connection to database...');
    console.log(`📡 URL: ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}`);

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

  } catch (error) {
    console.error('❌ Failed to fix enum:', error.message);
    console.log('� This script is optional. The application may still work without it.');
  } finally {
    await prisma.$disconnect();
  }
}

fixUserTypeEnum().catch(err => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
