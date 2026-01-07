const express = require('express');
const { PrismaClient } = require('@prisma/client');
const cors = require('cors');
const session = require('express-session');
require('dotenv').config();

// Import passport configuration
const passport = require('./config/passport');

const app = express();
const prisma = new PrismaClient();

// Middleware
// CORS: echo request origin to allow deployed frontend (Render) and dev
app.use(cors({
  origin: true, // reflect the request origin
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Handle preflight
app.options('*', cors());
app.use(express.json());

// Session middleware for OAuth
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Test Database Connection
const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 
               process.env.DATABASE_URL?.startsWith('file:') ? 'SQLite' : 'Database';

// Initialize database connection
async function initializeDatabase() {
  try {
    await prisma.$connect();
    console.log(`✅ Connected to ${dbType}`);
    
    // Test database connection and setup if needed
    try {
      const userCount = await prisma.user.count();
      console.log(`📊 Database ready with ${userCount} users`);
      
      if (userCount === 0 && process.env.NODE_ENV === 'production') {
        console.log('🆕 Empty database detected, setting up...');
        await setupDatabase();
      }
    } catch (tableError) {
      if (tableError.code === 'P2021') {
        console.log('🆕 Database tables not found, setting up...');
        await setupDatabase();
      } else {
        throw tableError;
      }
    }
    
    if (process.env.NODE_ENV === 'production') {
      console.log('✅ Production database connected successfully');
    }
  } catch (err) {
    console.error(`❌ ${dbType} connection error:`, err);
    process.exit(1);
  }
}

// Setup database with tables and sample data
async function setupDatabase() {
  try {
    console.log('🗄️  Creating database tables...');
    
    // Use Prisma's programmatic API to create tables
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "fullName" TEXT NOT NULL,
        "username" TEXT NOT NULL UNIQUE,
        "email" TEXT NOT NULL UNIQUE,
        "phoneNumber" TEXT,
        "password" TEXT,
        "userType" TEXT,
        "primarySkill" TEXT,
        "secondarySkill" TEXT,
        "agreeToTerms" BOOLEAN NOT NULL DEFAULT false,
        "profileComplete" BOOLEAN NOT NULL DEFAULT false,
        "googleId" TEXT UNIQUE,
        "location" TEXT,
        "bio" TEXT,
        "hourlyRate" TEXT,
        "additionalSkills" TEXT,
        "instagram" TEXT,
        "twitter" TEXT,
        "portfolio" TEXT,
        "portfolioLinks" JSON,
        "availability" TEXT DEFAULT 'available',
        "role" TEXT NOT NULL DEFAULT 'user',
        "status" TEXT NOT NULL DEFAULT 'active',
        "suspensionReason" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "gigs" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "category" TEXT NOT NULL,
        "price" DOUBLE PRECISION NOT NULL,
        "deliveryTime" INTEGER NOT NULL,
        "requirements" TEXT,
        "skills" TEXT,
        "priceRange" TEXT,
        "negotiable" BOOLEAN NOT NULL DEFAULT false,
        "location" TEXT,
        "workArrangement" TEXT,
        "status" TEXT NOT NULL DEFAULT 'active',
        "adminNotes" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        "createdById" TEXT NOT NULL,
        FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "saved_gigs" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "userId" TEXT NOT NULL,
        "gigId" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("gigId") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        UNIQUE("userId", "gigId")
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "gig_applications" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "gigId" TEXT NOT NULL,
        "applicantId" TEXT NOT NULL,
        "message" TEXT,
        "proposedRate" DOUBLE PRECISION,
        "proposedDeliveryTime" INTEGER,
        "status" TEXT NOT NULL DEFAULT 'pending',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        FOREIGN KEY ("gigId") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("applicantId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        UNIQUE("gigId", "applicantId")
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "notifications" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "userId" TEXT NOT NULL,
        "type" TEXT NOT NULL,
        "title" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "read" BOOLEAN NOT NULL DEFAULT false,
        "action" TEXT,
        "metadata" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "conversations" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "gigId" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        FOREIGN KEY ("gigId") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "conversation_participants" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "conversationId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "lastReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        UNIQUE("conversationId", "userId")
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "messages" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "conversationId" TEXT NOT NULL,
        "senderId" TEXT NOT NULL,
        "content" TEXT NOT NULL,
        "messageType" TEXT NOT NULL DEFAULT 'text',
        "read" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `;
    
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "reports" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "type" TEXT NOT NULL,
        "reason" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'pending',
        "adminNotes" TEXT,
        "reviewedAt" TIMESTAMP(3),
        "reviewedBy" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        "reporterId" TEXT NOT NULL,
        "reportedUserId" TEXT,
        "gigId" TEXT,
        FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("reportedUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("gigId") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `;
    
    console.log('✅ Database tables created');
    
    console.log('👑 Creating admin user...');
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const adminUser = await prisma.user.create({
      data: {
        fullName: 'Admin User',
        username: 'admin',
        email: 'admin@kre8.com',
        password: hashedPassword,
        userType: 'professional',
        role: 'admin',
        status: 'active',
        profileComplete: true,
        primarySkill: 'Platform Administration',
        secondarySkill: 'System Management',
        location: 'Lagos, Nigeria',
        bio: 'Platform administrator responsible for managing users, content, and platform operations.',
        agreeToTerms: true,
        portfolioLinks: [] // Initialize with empty array instead of undefined
      }
    });
    
    console.log('✅ Admin user created successfully');
    console.log('🔑 Admin Login Credentials:');
    console.log(`   Email: ${adminUser.email}`);
    console.log(`   Password: admin123`);
    console.log(`   Username: ${adminUser.username}`);
    
    console.log('👤 Creating test user...');
    const testHashedPassword = await bcrypt.hash('password123', 10);
    
    const testUser = await prisma.user.create({
      data: {
        fullName: 'Test User',
        username: 'testuser',
        email: 'test@kre8.com',
        password: testHashedPassword,
        userType: 'professional',
        role: 'user',
        status: 'active',
        profileComplete: true,
        primarySkill: 'Web Development',
        secondarySkill: 'JavaScript',
        location: 'Lagos, Nigeria',
        bio: 'Test user for development and testing purposes.',
        agreeToTerms: true
      }
    });
    
    console.log('✅ Test user created successfully');
    console.log('🔑 Test User Credentials:');
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Password: password123`);
    console.log(`   Username: ${testUser.username}`);
    
    console.log('💼 Creating sample gig...');
    const sampleGig = await prisma.gig.create({
      data: {
        title: 'Sample Web Development Project',
        description: 'This is a sample gig created for testing purposes. Perfect for developers looking to showcase their skills.',
        category: 'web-development',
        price: 500.00,
        deliveryTime: 7,
        requirements: 'HTML, CSS, JavaScript, React',
        skills: 'Frontend Development, React, JavaScript',
        priceRange: '$400-$600',
        negotiable: true,
        location: 'Remote',
        workArrangement: 'Remote',
        status: 'active',
        createdById: adminUser.id
      }
    });
    
    console.log('✅ Sample gig created successfully');
    console.log('🎉 Database setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  }
}

// Make prisma available to routes
app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/gigs', require('./routes/gigs'));
app.use('/api/saved-gigs', require('./routes/savedGigs'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/admin', require('./routes/admin'));

// Initialize database
initializeDatabase();

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 
                 process.env.DATABASE_URL?.startsWith('file:') ? 'SQLite' : 'Unknown';
  
  res.json({ 
    status: 'OK', 
    message: 'KRE8 API Server is running',
    database: dbType,
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const PORT = process.env.PORT || 5000;

// Only start the server if this file is run directly (not when imported for tests)
if (require.main === module) {
  app.listen(PORT, () => {
    const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 
                   process.env.DATABASE_URL?.startsWith('file:') ? 'SQLite' : 'Database';
    
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
    console.log(`🗄️  Database: ${dbType} with Prisma ORM`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

// Export the Express app for testing
module.exports = { app };

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
