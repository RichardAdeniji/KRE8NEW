const { execSync } = require('child_process');
const path = require('path');

console.log('🚀 Starting production deployment...');

try {
  // Load environment variables
  require('dotenv').config();

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('❌ DATABASE_URL environment variable is not set');
    process.exit(1);
  }

  console.log('📡 Using production database');

  // Use the direct path to Prisma CLI to avoid permission issues
  const prismaPath = path.join(__dirname, 'node_modules', 'prisma', 'build', 'index.js');

  // Step 1: Resolve known failed migration
  console.log('\n🔍 Resolving known failed migration...');
  try {
    console.log('📝 Marking failed migration as rolled-back: 20260727120000_add_gig_clicks');
    execSync(`node ${prismaPath} migrate resolve --rolled-back "20260727120000_add_gig_clicks"`, {
      stdio: 'inherit',
      cwd: path.join(__dirname),
      env: { ...process.env, DATABASE_URL: dbUrl }
    });
    console.log('✅ Failed migration marked as rolled-back successfully');
  } catch (resolveError) {
    console.log('ℹ️  Migration may not exist or is already resolved, continuing...');
  }

  // Step 1.5: Clean up any partially created table
  console.log('\n🧹 Cleaning up any partially created table...');
  try {
    execSync(`node ${prismaPath} db execute --stdin`, {
      input: 'DROP TABLE IF EXISTS "gig_clicks";',
      stdio: 'inherit',
      cwd: path.join(__dirname),
      env: { ...process.env, DATABASE_URL: dbUrl }
    });
    console.log('✅ Cleanup completed');
  } catch (cleanupError) {
    console.log('ℹ️  Cleanup may not be necessary, continuing...');
  }

  // Step 1.6: Resolve failed cv/portfolio migration
  console.log('\n🔍 Resolving failed cv/portfolio migration...');
  try {
    console.log('📝 Marking failed migration as rolled-back: 20260826120000_add_cv_and_portfolio_fields');
    execSync(`node ${prismaPath} migrate resolve --rolled-back "20260826120000_add_cv_and_portfolio_fields"`, {
      stdio: 'inherit',
      cwd: path.join(__dirname),
      env: { ...process.env, DATABASE_URL: dbUrl }
    });
    console.log('✅ Failed migration marked as rolled-back successfully');
  } catch (resolveError) {
    console.log('ℹ️  Migration may not exist or is already resolved, continuing...');
  }

  // Step 1.7: Resolve failed social media fields migration
  console.log('\n🔍 Resolving failed social media fields migration...');
  try {
    console.log('📝 Marking failed migration as rolled-back: 20261005120000_add_social_media_fields');
    execSync(`node ${prismaPath} migrate resolve --rolled-back "20261005120000_add_social_media_fields"`, {
      stdio: 'inherit',
      cwd: path.join(__dirname),
      env: { ...process.env, DATABASE_URL: dbUrl }
    });
    console.log('✅ Failed migration marked as rolled-back successfully');
  } catch (resolveError) {
    console.log('ℹ️  Migration may not exist or is already resolved, continuing...');
  }

  // Step 1.8: Resolve failed usertype migration
  console.log('\n🔍 Resolving failed usertype migration...');
  try {
    console.log('📝 Marking failed migration as rolled-back: 20261021120000_convert_usertype_to_creative');
    execSync(`node ${prismaPath} migrate resolve --rolled-back "20261021120000_convert_usertype_to_creative"`, {
      stdio: 'inherit',
      cwd: path.join(__dirname),
      env: { ...process.env, DATABASE_URL: dbUrl }
    });
    console.log('✅ Failed migration marked as rolled-back successfully');
  } catch (resolveError) {
    console.log('ℹ️  Migration may not exist or is already resolved, continuing...');
  }

  // Step 2: Deploy pending migrations
  console.log('\n🔄 Deploying pending migrations...');
  execSync(`node ${prismaPath} migrate deploy`, {
    stdio: 'inherit',
    cwd: path.join(__dirname),
    env: { ...process.env, DATABASE_URL: dbUrl }
  });
  console.log('✅ Migrations deployed successfully');

  // Step 3: Start the server
  console.log('\n🌟 Starting server...');
  execSync('node server.js', {
    stdio: 'inherit',
    cwd: path.join(__dirname),
    env: { ...process.env, DATABASE_URL: dbUrl }
  });

} catch (error) {
  console.error('❌ Deployment failed:', error.message);
  process.exit(1);
}
