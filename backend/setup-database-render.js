const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function setupDatabase() {
  try {
    console.log('🔄 Setting up KRE8 database on Render...');
    
    // Connect to database
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL database');
    
    // Read and execute the SQL setup script
    const sqlScript = fs.readFileSync(path.join(__dirname, 'setup-render-db.sql'), 'utf8');
    
    // Split the script into individual statements
    const statements = sqlScript
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Executing ${statements.length} SQL statements...`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          await prisma.$executeRawUnsafe(statement);
          console.log(`✅ Statement ${i + 1}/${statements.length} executed`);
        } catch (error) {
          if (error.message.includes('already exists') || error.message.includes('duplicate key')) {
            console.log(`⚠️  Statement ${i + 1} skipped (already exists)`);
          } else {
            console.error(`❌ Error in statement ${i + 1}:`, error.message);
          }
        }
      }
    }
    
    // Verify setup
    const userCount = await prisma.user.count();
    const adminCount = await prisma.user.count({ where: { role: 'admin' } });
    
    console.log('\n🎉 Database setup completed successfully!');
    console.log(`📊 Total users: ${userCount}`);
    console.log(`👑 Admin users: ${adminCount}`);
    
    if (adminCount > 0) {
      const adminUser = await prisma.user.findFirst({ where: { role: 'admin' } });
      console.log(`\n🔑 Admin Login Credentials:`);
      console.log(`   Email: ${adminUser.email}`);
      console.log(`   Password: password`);
      console.log(`   Username: ${adminUser.username}`);
    }
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  setupDatabase();
}

module.exports = { setupDatabase };
