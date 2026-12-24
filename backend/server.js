const express = require('express');
const { PrismaClient } = require('@prisma/client');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const passport = require('passport');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

require('dotenv').config();

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 10000;

// Trust proxy (Render)
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000,https://kre8.ng,https://www.kre8.ng')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, cb) {
    if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin)) {
      return cb(null, true);
    }
    return cb(null, false);
  },
  credentials: true,
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests from this IP, please try again later!' },
});

const authenticatedLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

const publicApiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 90,
  standardHeaders: true,
  legacyHeaders: false,
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(session({
  secret: process.env.SESSION_SECRET || 'kre8-dev-session',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));

app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'kre8-backend' });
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
app.use('/api/drops', publicApiLimiter, require('./routes/drops'));
app.use('/api/shipping', authenticatedLimiter, require('./routes/shipping'));
app.use('/api/seo', publicApiLimiter, require('./routes/seo'));

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

async function start() {
  try {
    await prisma.$connect();
    const userCount = await prisma.user.count();
    console.log('✅ Connected to PostgreSQL');
    console.log(`📊 Database ready with ${userCount} users`);
  } catch (e) {
    console.error('DB connect failed', e);
  }
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
  });
}

start();

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
