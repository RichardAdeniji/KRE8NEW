const express = require('express');
const { PrismaClient } = require('@prisma/client');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs').promises;
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { authenticateToken, isAdmin } = require('./middleware/auth');
require('dotenv').config();

// Import passport configuration
const passport = require('./config/passport');

const app = express();
const prisma = new PrismaClient();

// Render / Cloudflare sit behind a proxy. Without this, rate-limit keys
// collapse onto the proxy IP and lock every user out of auth.
app.set('trust proxy', 1);

// 1. Helmet for security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  // Optional but recommended while you're serving images cross-origin:
  crossOriginEmbedderPolicy: false,
}));

// 2. Rate Limiters
// Login/Register limiter: 10 attempts per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  message: { success: false, message: 'Too many login attempts! Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public API limiter: 60 requests per minute per IP (more strict)
const publicApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 60,
  message: 'Too many requests from this IP, please try again later!',
  standardHeaders: true,
  legacyHeaders: false,
});

// Authenticated API limiter: 30 requests per minute per user
const authenticatedLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 30,
  message: 'Too many requests! Please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict limiter for write operations (create/update/delete)
const writeOperationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  message: 'Too many write operations! Please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Very strict limiter for import endpoint (only 1 request per 10 minutes)
const importLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  limit: 1,
  message: 'Import already ran recently! Please try again after 10 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { success: false, message: 'Too many messages. Please try again in a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
// CORS: Restricted to allowed origins
const allowedOrigins = ['https://kre8.ng', 'http://localhost:1124'];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Handle preflight
app.options('*', cors());
app.use(express.json());

// Ensure upload directories exist
const ensureUploadDirectories = async () => {
  const dirs = [
    path.join(__dirname, 'uploads'),
    path.join(__dirname, 'uploads/avatars'),
    path.join(__dirname, 'uploads/profile-music')
  ];
  
  for (const dir of dirs) {
    try {
      await fs.mkdir(dir, { recursive: true });
      console.log(`✅ Directory ensured: ${dir}`);
    } catch (error) {
      console.log(`⚠️ Directory already exists or error creating: ${dir}`, error.message);
    }
  }
};

// Ensure directories on startup
ensureUploadDirectories();

// Serve uploaded profile music files with permissive CORS
app.use('/api/uploads/profile-music', cors({
  origin: '*',
  methods: ['GET'],
  allowedHeaders: ['Content-Type']
}), express.static(path.join(__dirname, 'uploads/profile-music')));

// Serve uploaded avatar files with permissive CORS
app.use('/api/uploads/avatars', cors({
  origin: '*',
  methods: ['GET'],
  allowedHeaders: ['Content-Type']
}), express.static(path.join(__dirname, 'uploads/avatars')));

// Session middleware for OAuth
const sessionSecret = process.env.SESSION_SECRET;
if (process.env.NODE_ENV === 'production' && !sessionSecret) {
  throw new Error('SESSION_SECRET environment variable is required in production');
}

app.use(session({
  secret: sessionSecret || 'your-session-secret-change-in-production',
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
const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 'Database';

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
    console.log('🗄️  Setting up database schema...');

    // Use Prisma's migrate command to sync schema with database
    const { execSync } = require('child_process');
    try {
      execSync('npx prisma migrate deploy', { stdio: 'inherit' });
      console.log('✅ Database schema synchronized with migrations');
    } catch (migrateError) {
      console.log('⚠️ Migration failed, trying db push...');

      try {
        execSync('npx prisma db push', { stdio: 'inherit' });
        console.log('✅ Database schema synchronized with push');
      } catch (pushError) {
        console.error('❌ Failed to synchronize database schema:', pushError.message);
        throw pushError;
      }
    }

    // Don't auto-create admin or test users in production
    // Users should be created manually through proper setup process
    console.log('📝 Admin and test user creation skipped - must be created manually');

    console.log('\n🎉 Database setup completed successfully!');
    console.log('🚀 Your application is ready to deploy!');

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

// Routes with rate limiters
// Only brute-force endpoints get the tight auth limiter.
// Google OAuth + email/username availability checks must stay open or the
// auth page locks itself after a few keystrokes.
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/admin/login', authLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', authenticatedLimiter, require('./routes/users'));
app.use('/api/stats', authenticatedLimiter, require('./routes/stats'));
app.use('/api/gigs', publicApiLimiter, authenticatedLimiter, require('./routes/gigs'));
app.use('/api/saved-gigs', authenticatedLimiter, require('./routes/savedGigs'));
app.use('/api/notifications', authenticatedLimiter, require('./routes/notifications'));
app.use('/api/messages', authenticatedLimiter, require('./routes/messages'));
app.use('/api/admin', authenticatedLimiter, require('./routes/admin'));
app.use('/api/import', importLimiter, authenticateToken, isAdmin, require('./routes/import'));

// Newsletter routes (public unsubscribe, protected admin send)
app.use(require('./routes/newsletter'));

// Public contact form
app.use('/api', contactLimiter, require('./routes/contact'));

// Initialize database
initializeDatabase();

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 'Unknown';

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
    const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 'Database';

    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
    console.log(`🗄️  Database: ${dbType} with Prisma ORM`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

// Export the Express app and rate limiters for testing and route usage
module.exports = { 
  app,
  authLimiter,
  publicApiLimiter,
  authenticatedLimiter,
  writeOperationLimiter
};

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
