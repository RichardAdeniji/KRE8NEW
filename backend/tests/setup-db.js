const { PrismaClient } = require('@prisma/client');

async function setupTestDatabase() {
  const prisma = new PrismaClient();
  
  try {
    // Connect to the database
    await prisma.$connect();
    
    // Delete all data from the database
    await prisma.$transaction([
      prisma.gig.deleteMany({}),
      prisma.user.deleteMany({}),
    ]);
    
    console.log('Test database has been reset');
    return prisma;
  } catch (error) {
    console.error('Error setting up test database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the setup if this file is executed directly
if (require.main === module) {
  setupTestDatabase();
}

module.exports = setupTestDatabase;
