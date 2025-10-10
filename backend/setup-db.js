const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up KRE8 Database...\n');

// Step 1: Clean up old files
console.log('📦 Step 1: Cleaning up...');
const dbPath = path.join(__dirname, 'dev.db');
if (fs.existsSync(dbPath)) {
  try {
    fs.unlinkSync(dbPath);
    console.log('✅ Removed old database');
  } catch (err) {
    console.log('⚠️  Could not remove old database (it may be in use)');
  }
}

// Step 2: Generate Prisma Client
console.log('\n📦 Step 2: Generating Prisma Client...');
try {
  execSync('npx prisma generate', { stdio: 'inherit' });
  console.log('✅ Prisma Client generated');
} catch (err) {
  console.error('❌ Failed to generate Prisma Client');
  process.exit(1);
}

// Step 3: Create database and run migrations
console.log('\n📦 Step 3: Creating database...');
try {
  execSync('npx prisma migrate dev --name init', { stdio: 'inherit' });
  console.log('✅ Database created and migrated');
} catch (err) {
  console.error('❌ Failed to create database');
  process.exit(1);
}

console.log('\n✅ Database setup complete!');
console.log('\n🎯 Next steps:');
console.log('   1. Run: npm run dev');
console.log('   2. Test registration at http://localhost:3000/signup');
console.log('   3. View database: npm run prisma:studio\n');
