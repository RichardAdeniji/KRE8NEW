const { PrismaClient } = require('@prisma/client');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function diagnoseMigrationFailure() {
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL is not defined in .env');
    console.error('💡 This script requires access to the production database to diagnose the failure.');
    console.error('💡 To run against production, set DATABASE_URL in .env or pass it as an environment variable.');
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

  try {
    console.log('🔍 Diagnosing migration failure...\n');
    console.log(`📡 Connected to: ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}\n`);

    // 1. Check migration history
    console.log('--- Migration History ---');
    const migrations = await prisma.$queryRawUnsafe(`
      SELECT migration_name, started_at, finished_at, rolled_back_at, applied_steps_count
      FROM "_prisma_migrations"
      ORDER BY started_at DESC
      LIMIT 5
    `);
    console.table(migrations);

    // 2. Check current enum values
    console.log('\n--- Current UserType Enum Values ---');
    const enumValues = await prisma.$queryRawUnsafe(`
      SELECT enumlabel
      FROM pg_enum
      WHERE enumtypid = (
        SELECT oid FROM pg_type WHERE typname = 'UserType'
      )
      ORDER BY enumsortorder
    `);
    console.table(enumValues);

    // 3. Check userType distribution in users table
    console.log('\n--- userType Distribution in users Table ---');
    const userTypeDist = await prisma.$queryRawUnsafe(`
      SELECT
        COALESCE("userType"::text, 'NULL') as user_type,
        COUNT(*) as total
      FROM "users"
      GROUP BY "userType"::text
      ORDER BY total DESC
    `);
    console.table(userTypeDist);

    // 4. Check column type and attributes
    console.log('\n--- users.userType Column Definition ---');
    const columnDef = await prisma.$queryRawUnsafe(`
      SELECT
        column_name,
        data_type,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_name = 'users'
        AND column_name = 'userType'
        AND table_schema = 'public'
    `);
    console.table(columnDef);

    // 5. Check for any columns using UserType enum
    console.log('\n--- All Columns Using UserType Enum ---');
    const enumColumns = await prisma.$queryRawUnsafe(`
      SELECT
        table_schema,
        table_name,
        column_name
      FROM information_schema.columns
      WHERE udt_name = 'UserType'
        AND table_schema = 'public'
    `);
    console.table(enumColumns);

    // 6. Check for any constraints on userType
    console.log('\n--- Constraints on users.userType ---');
    const constraints = await prisma.$queryRawUnsafe(`
      SELECT
        conname as constraint_name,
        contype as constraint_type,
        pg_get_constraintdef(oid) as definition
      FROM pg_constraint
      WHERE conrelid = 'users'::regclass
        AND conname ILIKE '%usertype%'
    `);
    console.table(constraints);

    console.log('\n✅ Diagnosis complete.\n');

    // Provide recommendations
    console.log('--- Recommendations ---');
    const failedMigration = migrations.find(m => m.migration_name === '20261021120000_convert_usertype_to_creative');

    if (failedMigration) {
      if (failedMigration.rolled_back_at) {
        console.log('✅ The failed migration is already marked as rolled-back.');
        console.log('💡 You can proceed with the corrected migration.');
      } else {
        console.log('⚠️  The failed migration exists but is not marked as rolled-back.');
        console.log('💡 You need to mark it as rolled-back after verifying the database state.');
      }
    } else {
      console.log('ℹ️  No failed migration record found in _prisma_migrations.');
    }

    const hasCreative = enumValues.some(v => v.enumlabel === 'creative');
    const columnIsText = columnDef[0]?.data_type === 'text';

    if (hasCreative && columnIsText) {
      console.log('⚠️  The migration may have partially executed:');
      console.log('   - "creative" enum value exists');
      console.log('   - Column is currently text type');
      console.log('💡 You may need to manually revert before retrying.');
    } else if (!hasCreative && !columnIsText) {
      console.log('✅ The migration likely did not execute any changes.');
      console.log('💡 Safe to mark as rolled-back and retry.');
    } else {
      console.log('⚠️  Database state is unclear. Manual inspection recommended.');
    }

  } catch (error) {
    console.error('❌ Diagnosis failed:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

diagnoseMigrationFailure().catch(err => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
