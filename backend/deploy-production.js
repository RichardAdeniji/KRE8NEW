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

  // Step 1: Check for failed migrations and resolve them
  console.log('\n🔍 Checking for failed migrations...');
  try {
    // Get migration status
    const statusOutput = execSync(`node ${prismaPath} migrate status`, {
      encoding: 'utf8',
      cwd: path.join(__dirname),
      env: { ...process.env, DATABASE_URL: dbUrl }
    });
    
    console.log('Migration status:', statusOutput);
    
    // Check if there are failed migrations
    if (statusOutput.includes('failed')) {
      console.log('⚠️  Failed migrations detected, attempting to resolve...');
      
      // Extract failed migration names from status output
      const failedMigrations = statusOutput.match(/(\d{14}_\w+)/g);
      
      if (failedMigrations && failedMigrations.length > 0) {
        for (const migration of failedMigrations) {
          console.log(`📝 Resolving failed migration: ${migration}`);
          try {
            execSync(`node ${prismaPath} migrate resolve --rolled-back "${migration}"`, {
              stdio: 'inherit',
              cwd: path.join(__dirname),
              env: { ...process.env, DATABASE_URL: dbUrl }
            });
            console.log(`✅ Resolved migration: ${migration}`);
          } catch (resolveError) {
            console.error(`❌ Failed to resolve migration ${migration}:`, resolveError.message);
            // Continue with other migrations even if one fails
          }
        }
      }
    } else {
      console.log('✅ No failed migrations detected');
    }
  } catch (statusError) {
    console.log('⚠️  Could not check migration status, proceeding with deployment...');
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
