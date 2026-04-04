const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixUserTypeEnum() {
  try {
    console.log('🔄 Attempting to fix UserType enum in PostgreSQL...');
    
    // Connect to database
    await prisma.$connect();
    console.log('✅ Connected to database');

    // 1. Create the enum type if it doesn't exist
    try {
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          CREATE TYPE "UserType" AS ENUM ('freelancer', 'professional');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
      console.log('✅ UserType enum created or already exists');
    } catch (e) {
      console.error('⚠️ Error creating UserType enum:', e.message);
    }

    // 2. Alter the column to use the enum type
    try {
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'users' AND column_name = 'userType' AND data_type = 'text'
          ) THEN
            ALTER TABLE "users" ALTER COLUMN "userType" TYPE "UserType" USING "userType"::"UserType";
            console.log('✅ Column userType altered to use UserType enum');
          END IF;
        END $$;
      `);
    } catch (e) {
      // If the table doesn't exist yet, that's fine too
      if (e.message.includes('does not exist')) {
        console.log('ℹ️ users table does not exist yet. This is normal if you haven\'t run setup-database-render.js yet.');
      } else {
        console.error('⚠️ Error altering userType column:', e.message);
      }
    }

    console.log('🎉 Fix script finished!');
    
  } catch (error) {
    console.error('❌ Failed to run fix script:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixUserTypeEnum();
