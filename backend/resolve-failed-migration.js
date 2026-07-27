const { execSync } = require('child_process');
const path = require('path');

console.log('🔧 Resolving failed Prisma migration on production database...');

try {
  // Check if DATABASE_URL is set (for production)
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('❌ DATABASE_URL environment variable is not set');
    console.error('This script must be run with production database credentials');
    process.exit(1);
  }

  console.log('📡 Using production database');
  
  // Mark the failed migration as rolled back since it didn't complete
  console.log('📝 Marking failed migration 20260727120000_add_gig_clicks as rolled back...');
  execSync('npx prisma migrate resolve --rolled-back "20260727120000_add_gig_clicks"', {
    stdio: 'inherit',
    cwd: path.join(__dirname),
    env: { ...process.env, DATABASE_URL: dbUrl }
  });
  
  console.log('✅ Failed migration resolved successfully!');
  console.log('🚀 You can now deploy the new migration.');
  
} catch (error) {
  console.error('❌ Error resolving migration:', error.message);
  process.exit(1);
}
