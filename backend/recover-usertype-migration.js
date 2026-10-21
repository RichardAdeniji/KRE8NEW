const { PrismaClient } = require('@prisma/client');
const { execSync } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function recoverMigration() {
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL is not defined in .env');
    console.error('💡 This script requires access to the production database.');
    process.exit(1);
  }

  if (!process.env.DATABASE_URL.startsWith('postgresql')) {
    console.error('❌ This script only works with PostgreSQL databases');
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

  const prismaPath = path.join(__dirname, 'node_modules', 'prisma', 'build', 'index.js');

  try {
    console.log('🔧 Starting UserType migration recovery...\n');
    console.log(`📡 Connected to: ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}\n`);

    // Step 1: Check current database state
    console.log('--- Step 1: Checking current database state ---');

    const enumValues = await prisma.$queryRawUnsafe(`
      SELECT enumlabel
      FROM pg_enum
      WHERE enumtypid = (
        SELECT oid FROM pg_type WHERE typname = 'UserType'
      )
      ORDER BY enumsortorder
    `);

    const columnDef = await prisma.$queryRawUnsafe(`
      SELECT data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'users'
        AND column_name = 'userType'
        AND table_schema = 'public'
    `);

    const userTypeDist = await prisma.$queryRawUnsafe(`
      SELECT
        COALESCE("userType"::text, 'NULL') as user_type,
        COUNT(*) as total
      FROM "users"
      GROUP BY "userType"::text
      ORDER BY total DESC
    `);

    console.log('Current enum values:', enumValues.map(v => v.enumlabel).join(', '));
    console.log('Column type:', columnDef[0]?.data_type);
    console.log('User type distribution:', userTypeDist.map(u => `${u.user_type}: ${u.total}`).join(', '));

    const hasCreative = enumValues.some(v => v.enumlabel === 'creative');
    const columnIsText = columnDef[0]?.data_type === 'text';

    // Step 2: Check migration history
    console.log('\n--- Step 2: Checking migration history ---');
    const failedMigration = await prisma.$queryRawUnsafe(`
      SELECT migration_name, started_at, finished_at, rolled_back_at
      FROM "_prisma_migrations"
      WHERE migration_name = '20261021120000_convert_usertype_to_creative'
    `);

    if (failedMigration.length > 0) {
      console.log('Migration record found:');
      console.log('  - Started:', failedMigration[0].started_at);
      console.log('  - Finished:', failedMigration[0].finished_at);
      console.log('  - Rolled back:', failedMigration[0].rolled_back_at);
    } else {
      console.log('No migration record found.');
    }

    // Step 3: Determine recovery strategy
    console.log('\n--- Step 3: Determining recovery strategy ---');

    let needRevert = false;

    if (hasCreative && columnIsText) {
      console.log('⚠️  Partial execution detected:');
      console.log('   - "creative" enum value exists');
      console.log('   - Column is text type');
      console.log('   - Need to revert partial changes');
      needRevert = true;
    } else if (hasCreative && !columnIsText) {
      console.log('⚠️  Unexpected state:');
      console.log('   - "creative" enum value exists');
      console.log('   - Column is enum type');
      console.log('   - Migration may have partially succeeded');
      console.log('💡 Manual inspection required');
      process.exit(1);
    } else if (!hasCreative && columnIsText) {
      console.log('⚠️  Unexpected state:');
      console.log('   - "creative" enum value does not exist');
      console.log('   - Column is text type');
      console.log('   - Need to restore enum and convert column back');
      needRevert = true;
    } else {
      console.log('✅ Database appears to be in pre-migration state');
      console.log('   - No "creative" enum value');
      console.log('   - Column is enum type');
      console.log('   - Safe to proceed with corrected migration');
    }

    // Step 4: Revert partial changes if needed
    if (needRevert) {
      console.log('\n--- Step 4: Reverting partial changes ---');

      if (columnIsText) {
        console.log('Converting column back to enum type...');

        // First, ensure we have all legacy enum values
        const currentValues = enumValues.map(v => v.enumlabel);
        const requiredValues = ['freelancer', 'company', 'admin', 'super_admin', 'professional', 'client'];

        const missingValues = requiredValues.filter(v => !currentValues.includes(v));

        if (missingValues.length > 0) {
          console.log('Missing enum values:', missingValues.join(', '));
          console.log('Recreating enum with all values...');

          await prisma.$executeRawUnsafe(`
            DROP TYPE IF EXISTS "UserType";
            CREATE TYPE "UserType" AS ENUM ('freelancer', 'company', 'admin', 'super_admin', 'professional', 'client');
          `);
          console.log('✅ Enum recreated with legacy values');
        }

        // Convert column back to enum
        await prisma.$executeRawUnsafe(`
          ALTER TABLE "users"
            ALTER COLUMN "userType" TYPE "UserType"
            USING "userType"::"UserType";
        `);
        console.log('✅ Column converted back to enum type');
      }

      if (hasCreative) {
        console.log('Removing "creative" enum value...');
        // Can't remove enum values directly, need to recreate
        await prisma.$executeRawUnsafe(`
          ALTER TABLE "users" ALTER COLUMN "userType" TYPE text USING "userType"::text;
          DROP TYPE "UserType";
          CREATE TYPE "UserType" AS ENUM ('freelancer', 'company', 'admin', 'super_admin', 'professional', 'client');
          ALTER TABLE "users"
            ALTER COLUMN "userType" TYPE "UserType"
            USING "userType"::"UserType";
        `);
        console.log('✅ Enum restored to legacy values');
      }

      console.log('✅ Partial changes reverted');
    }

    // Step 5: Mark failed migration as rolled-back
    console.log('\n--- Step 5: Marking failed migration as rolled-back ---');
    try {
      execSync(`node ${prismaPath} migrate resolve --rolled-back "20261021120000_convert_usertype_to_creative"`, {
        stdio: 'inherit',
        cwd: __dirname,
        env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL }
      });
      console.log('✅ Migration marked as rolled-back');
    } catch (resolveError) {
      console.log('ℹ️  Migration may already be resolved or does not exist');
    }

    console.log('\n✅ Recovery complete!');
    console.log('\nNext steps:');
    console.log('1. Verify the corrected migration file');
    console.log('2. Run: npx prisma migrate deploy');
    console.log('3. Verify the results');

  } catch (error) {
    console.error('❌ Recovery failed:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

recoverMigration().catch(err => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
