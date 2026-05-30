const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Testing database connection...');
    await prisma.$connect();
    console.log('✅ Connected successfully!');
    
    // Check if gigs table exists and its columns
    const result = await prisma.$queryRaw`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'gigs'
    `;
    console.log('📊 Gigs table columns:', result);
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Connection error:', error);
    console.error('Error details:', error.message);
    if (error.meta) console.error('Meta:', error.meta);
  }
}

main();