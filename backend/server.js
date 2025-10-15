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
// CORS: allow Render frontend and localhost during development
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  process.env.FRONTEND_URL_2 || '',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // allow non-browser requests (e.g., curl, server-to-server) where origin is undefined
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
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

prisma.$connect()
  .then(() => console.log(`✅ Connected to ${dbType}`))
  .catch((err) => console.error(`❌ ${dbType} connection error:`, err));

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
