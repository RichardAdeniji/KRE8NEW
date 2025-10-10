// Load environment variables from .env.test
require('dotenv').config({ path: '.env.test' });

// Set up any global test configurations
process.env.NODE_ENV = 'test';

// Import the database setup function
const setupTestDatabase = require('./setup-db');
const { PrismaClient } = require('@prisma/client');

// Global test variables
let prisma;

// Add any global test setup here
beforeAll(async () => {
  // Setup code that runs once before all tests
  prisma = await setupTestDatabase();
});

afterAll(async () => {
  // Cleanup code that runs once after all tests
  if (prisma) {
    await prisma.$disconnect();
  }
});

// Reset the database before each test
beforeEach(async () => {
  if (prisma) {
    await prisma.$disconnect();
  }
  prisma = await setupTestDatabase();
});
