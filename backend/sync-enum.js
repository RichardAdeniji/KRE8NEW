const { PrismaClient } = require('@prisma/client');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function syncUserTypeEnum() {
  if (!process.env.DATABASE_URL) {
    console.log('⚠️  DATABASE_URL is not defined. Skipping enum synchronization.');
    console.log('💡 This script is optional and should be run manually if needed.');
    return;
  }

  // Check if this is PostgreSQL
  if (!process.env.DATABASE_URL.startsWith('postgresql')) {
    console.log('⚠️  This script only works with PostgreSQL databases.');
    console.log('💡 Current DATABASE_URL is not PostgreSQL. Skipping enum synchronization.');
    return;
  }

  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔄 Connecting to database to sync UserType enum...');
    await prisma.$connect();
    console.log('✅ Connected successfully!');

    // 1. Get existing enum values
    const existingValuesResult = await prisma.$queryRawUnsafe(`
      SELECT enumlabel FROM pg_enum
      WHERE enumtypid = 'public."UserType"'::regtype;
    `);

    const existingValues = existingValuesResult.map(r => r.enumlabel);
    console.log('📊 Existing enum values:', existingValues);

    const requiredValues = ['freelancer', 'company', 'admin', 'super_admin', 'professional', 'client'];

    // 2. Add missing values
    for (const val of requiredValues) {
      if (!existingValues.includes(val)) {
        console.log(`➕ Adding value "${val}" to UserType enum...`);
        try {
          // ALTER TYPE ... ADD VALUE cannot be executed inside a transaction block (DO $$ ...)
          await prisma.$executeRawUnsafe(`ALTER TYPE "UserType" ADD VALUE '${val}'`);
          console.log(`✅ Added "${val}"`);
        } catch (e) {
          if (e.message.includes('already exists')) {
            console.log(`ℹ️ "${val}" already exists (concurrent update)`);
          } else {
            throw e;
          }
        }
      }
    }

    console.log('🎉 Enum synchronization complete!');

  } catch (error) {
    console.error('❌ Failed to sync enum:', error.message);
    if (error.message.includes('does not exist')) {
      console.log('💡 UserType enum does not exist. Creating it now...');
      try {
        await prisma.$executeRawUnsafe(`
          CREATE TYPE "UserType" AS ENUM ('freelancer', 'company', 'admin', 'super_admin', 'professional', 'client');
        `);
        console.log('✅ UserType enum created with all values.');
      } catch (createError) {
        console.error('❌ Failed to create enum:', createError.message);
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

syncUserTypeEnum();
