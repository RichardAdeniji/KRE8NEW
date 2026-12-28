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

  // Migrations need a direct connection: Neon's pooler breaks Prisma's advisory lock
  const migrationUrl = process.env.DIRECT_URL || dbUrl.replace('-pooler.', '.');

  // Step 2: Deploy pending migrations
  console.log('\n🔄 Deploying pending migrations...');
  execSync(`node ${prismaPath} migrate deploy`, {
    stdio: 'inherit',
    cwd: path.join(__dirname),
    env: { ...process.env, DATABASE_URL: migrationUrl }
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
