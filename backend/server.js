const express = require('express');
const { PrismaClient } = require('@prisma/client');
const cors = require('cors');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs').promises;
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
require('dotenv').config();

const passport = require('./config/passport');

const app = express();
const prisma = new PrismaClient();

app.set('trust proxy', 1);

app.use(
  compression({
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      return compression.filter(req, res);
    },
  })
);

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false,
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { success: false, message: 'Too many login attempts! Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const publicApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  message: 'Too many requests from this IP, please try again later!',
  standardHeaders: true,
  legacyHeaders: false,
});

const authenticatedLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  message: 'Too many requests! Please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const writeOperationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: 'Too many write operations! Please try again later.',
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

const allowedOrigins = ['https://kre8.ng', 'http://localhost:1124', 'https://kre-8-new-5zsj.vercel.app'];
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

app.options('*', cors());

app.use(express.json({
  verify: (req, res, buf) => {
    if (buf && buf.length) {
      req.rawBody = buf.toString('utf8');
    }
  },
}));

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

ensureUploadDirectories();

const publicMediaStatic = {
  maxAge: '30d',
  etag: true,
  lastModified: true,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
  },
};

app.use('/api/uploads/profile-music', cors({
  origin: '*',
  methods: ['GET'],
  allowedHeaders: ['Content-Type']
}), express.static(path.join(__dirname, 'uploads/profile-music'), publicMediaStatic));

app.use('/api/uploads/avatars', cors({
  origin: '*',
  methods: ['GET'],
  allowedHeaders: ['Content-Type']
}), express.static(path.join(__dirname, 'uploads/avatars'), publicMediaStatic));

const sessionSecret = process.env.SESSION_SECRET;
if (process.env.NODE_ENV === 'production' && !sessionSecret) {
  throw new Error('SESSION_SECRET environment variable is required in production');
}

const isProd = process.env.NODE_ENV === 'production';
const databaseUrl = process.env.DATABASE_URL;

function buildSessionStore() {
  if (!databaseUrl || !databaseUrl.startsWith('postgres')) {
    if (isProd) {
      console.warn('⚠️ DATABASE_URL is not Postgres — session store will use MemoryStore (not multi-instance safe)');
    }
    return undefined;
  }
  return new pgSession({
    conString: databaseUrl,
    createTableIfMissing: true,
    tableName: 'session',
    pruneSessionInterval: 60 * 15,
  });
}

const sessionStore = buildSessionStore();
if (sessionStore) {
  console.log('✅ Session store: connect-pg-simple (PostgreSQL)');
} else {
  console.log('⚠️ Session store: MemoryStore (dev/fallback only)');
}

app.use(session({
  store: sessionStore,
  secret: sessionSecret || 'your-session-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  name: 'kre8.sid',
  cookie: {
    secure: isProd,
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  },
}));

app.use(passport.initialize());
app.use(passport.session());

const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 'Database';

async function initializeDatabase() {
  try {
    await prisma.$connect();
    console.log(`✅ Connected to ${dbType}`);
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

async function setupDatabase() {
  try {
    console.log('🗄️  Setting up database schema...');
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
    console.log('📝 Admin and test user creation skipped - must be created manually');
    console.log('\n🎉 Database setup completed successfully!');
    console.log('🚀 Your application is ready to deploy!');
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  }
}

app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/admin/login', authLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', authenticatedLimiter, require('./routes/users'));
app.use('/api/stats', authenticatedLimiter, require('./routes/stats'));
app.use('/api/notifications', authenticatedLimiter, require('./routes/notifications'));
app.use('/api/messages', authenticatedLimiter, require('./routes/messages'));
app.use('/api/admin', authenticatedLimiter, require('./routes/admin'));

app.use(require('./routes/newsletter'));

app.use('/api/contact', contactLimiter);
app.use('/api', require('./routes/contact'));

app.use('/api/blog', publicApiLimiter, require('./routes/blog'));

{
  const dropServicePath = require.resolve('./services/dropService');
  require('./services/dropService');
  require.cache[dropServicePath].exports = require('./services/dropServiceWithBank');
}
app.use('/api/drops', publicApiLimiter, require('./routes/drops'));
app.use('/api/shipping', authenticatedLimiter, require('./routes/shipping'));

app.use('/api/seo', publicApiLimiter, require('./routes/seo'));

initializeDatabase();

const { expirePendingPayments } = require('./services/pendingExpiry');
if (require.main === module) {
  setInterval(() => {
    expirePendingPayments(prisma).catch((err) => console.error('Pending expiry failed:', err.message));
  }, 60 * 1000).unref();
}

app.get('/api/health', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 'Unknown';
  res.json({
    status: 'OK',
    message: 'KRE8 API Server is running',
    database: dbType,
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    const dbType = process.env.DATABASE_URL?.startsWith('postgresql') ? 'PostgreSQL' : 'Database';
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
    console.log(`🗄️  Database: ${dbType} with Prisma ORM`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

module.exports = { 
  app,
  authLimiter,
  publicApiLimiter,
  authenticatedLimiter,
  writeOperationLimiter
};

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
