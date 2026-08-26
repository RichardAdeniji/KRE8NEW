const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const passport = require('passport');
const { PrismaClient } = require('@prisma/client');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  console.warn('⚠️  WARNING: JWT_SECRET not set, using default (NOT SECURE FOR PRODUCTION)');
}

const SECRET_KEY = JWT_SECRET || 'your-secret-key-change-this-in-production';

const PUBLIC_USER_TYPES = ['freelancer', 'company', 'professional', 'client'];

const frontendBaseUrl = () => process.env.FRONTEND_URL || 'http://localhost:3000';

console.log('Environment variables check:', {
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ? 'SET' : 'MISSING',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? 'SET' : 'MISSING',
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,
  FRONTEND_URL: process.env.FRONTEND_URL,
  JWT_SECRET: process.env.JWT_SECRET ? 'SET' : 'MISSING'
});

router.get('/google', (req, res, next) => {
  console.log('Google OAuth initiation - Request URL:', req.originalUrl);
  console.log('Google OAuth initiation - Environment:', {
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ? 'SET' : 'MISSING',
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? 'SET' : 'MISSING',
    GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL
  });

  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  passport.authenticate('google', { failureMessage: true }, (err, user) => {
    const frontendUrl = frontendBaseUrl();

    if (err || !user) {
      console.error('Google OAuth callback failed:', err?.message || 'no user');
      const code = !user && !err ? 'no-user' : 'google-auth-failed';
      return res.redirect(`${frontendUrl}/auth?error=${code}`);
    }

    try {
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, userType: user.userType },
        SECRET_KEY,
        { expiresIn: '7d' }
      );

      const redirectUrl = `${frontendUrl}/auth/callback?token=${encodeURIComponent(token)}&success=true`;
      console.log('Google OAuth success, redirecting to frontend callback');
      return res.redirect(redirectUrl);
    } catch (error) {
      console.error('Google OAuth callback error:', error);
      return res.redirect(`${frontendUrl}/auth?error=auth-failed`);
    }
  })(req, res, next);
});

router.get('/callback', (req, res) => {
  const { token, success, error } = req.query;
  const frontendUrl = frontendBaseUrl();

  if (success && token) {
    return res.redirect(
      `${frontendUrl}/auth/callback?token=${encodeURIComponent(token)}&success=true`
    );
  }

  return res.redirect(`${frontendUrl}/auth?error=${encodeURIComponent(error || 'auth-failed')}`);
});

router.get('/check-email', async (req, res) => {
  try {
    const { email } = req.query;
    const prisma = req.prisma;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true }
    });

    res.json({ exists: !!existingUser });
  } catch (error) {
    console.error('Error checking email:', error);
    res.status(500).json({ success: false, message: 'Error checking email' });
  }
});

router.get('/check-username', async (req, res) => {
  try {
    const { username } = req.query;
    const prisma = req.prisma;

    if (!username) {
      return res.status(400).json({ success: false, message: 'Username is required' });
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        username: {
          equals: username,
          mode: 'insensitive'
        }
      },
      select: { id: true }
    });

    res.json({ exists: !!existingUser });
  } catch (error) {
    console.error('Error checking username:', error);
    res.status(500).json({ success: false, message: 'Error checking username' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { fullName, username, email, phoneNumber, password, userType, primarySkill, secondarySkill, agreeToTerms } = req.body;
    const prisma = req.prisma || new PrismaClient();

    console.log('Registration attempt:', {
      email,
      username,
      userType,
      hasPassword: !!password,
      agreeToTerms
    });

    if (!email || !password || !username || !fullName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: email, password, username, and full name are required.'
      });
    }

    const existingEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true }
    });

    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists'
      });
    }

    const existingUsername = await prisma.user.findFirst({
      where: {
        username: {
          equals: username,
          mode: 'insensitive'
        }
      },
      select: { id: true }
    });

    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: 'This username is already taken'
      });
    }

    if (userType && !PUBLIC_USER_TYPES.includes(userType)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid account type. Admin accounts cannot be created through registration.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const finalUserType = userType || null;
    const finalRole = 'user';
    const finalStatus = 'active';

    const isComplete = !!(
      fullName &&
      phoneNumber &&
      primarySkill &&
      secondarySkill &&
      finalUserType
    );

    const user = await prisma.user.create({
      data: {
        fullName,
        username,
        email,
        phoneNumber: phoneNumber || null,
        password: hashedPassword,
        userType: finalUserType,
        role: finalRole,
        status: finalStatus,
        primarySkill: primarySkill || null,
        secondarySkill: secondarySkill || null,
        agreeToTerms: !!agreeToTerms,
        profileComplete: isComplete
      }
    });
    console.log('✅ User created successfully:', user.id);

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, userType: user.userType },
      SECRET_KEY,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = user;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('❌ Registration Error Details:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack
    });

    if (error.code === 'P2002') {
      const field = error.meta?.target?.[0] || 'field';
      if (field.includes('email')) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email already exists'
        });
      } else if (field.includes('username')) {
        return res.status(400).json({
          success: false,
          message: 'This username is already taken'
        });
      }
    }

    if (error.message.includes('Invalid value') || error.message.includes('enum')) {
      return res.status(400).json({
        success: false,
        message: 'Database enum mismatch. Please wait for synchronization to complete.'
      });
    }

    res.status(400).json({
      success: false,
      message: process.env.NODE_ENV === 'production'
        ? 'Registration failed: ' + (error.message.split('\n')[0] || 'Unknown error')
        : error.message || 'Registration failed'
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const prisma = req.prisma || new PrismaClient();

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: user.status === 'suspended'
          ? 'Your account has been suspended. Please contact support.'
          : 'Your account is not active. Please contact support.'
      });
    }

    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: user.googleId
          ? 'This account uses Google sign-in. Please continue with Google.'
          : 'Invalid email or password'
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, userType: user.userType },
      SECRET_KEY,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const prisma = req.prisma || new PrismaClient();

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    console.log('Admin login attempt for:', email);

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      console.log('Admin login failed: User not found -', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: user.status === 'suspended'
          ? 'This admin account has been suspended.'
          : 'This admin account is not active.'
      });
    }

    console.log('User found, checking userType:', user.userType);
    if (!['admin', 'super_admin'].includes(user.userType)) {
      console.log('Admin login failed: Access denied for type -', user.userType);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      console.log('Admin login failed: Invalid password for -', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        userType: user.userType,
        role: user.role || (['admin', 'super_admin'].includes(user.userType) ? 'admin' : 'user')
      },
      SECRET_KEY,
      { expiresIn: '7d' }
    );

    console.log('Admin login successful for:', email);
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        userType: user.userType
      }
    });
  } catch (error) {
    console.error('Admin login error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Internal server error: ' + (error.message || 'Unknown error')
    });
  }
});

router.get('/check-admin', async (req, res) => {
  try {
    const prisma = req.prisma || new PrismaClient();

    let adminExists = false;
    try {
      const adminCount = await prisma.user.count({
        where: {
          userType: {
            in: ['admin', 'super_admin']
          }
        }
      });
      adminExists = adminCount > 0;
    } catch (prismaError) {
      console.error('Prisma admin count failed, trying raw query:', prismaError.message);
      const rawResult = await prisma.$queryRawUnsafe(`
        SELECT COUNT(*)::int as count FROM "users"
        WHERE "userType"::text IN ('admin', 'super_admin')
      `);
      adminExists = rawResult[0].count > 0;
    }

    res.json({
      exists: adminExists
    });
  } catch (error) {
    console.error('Error checking admin existence:', error.message);
    res.json({
      exists: true,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.use((error, req, res, next) => {
  console.error('Auth route error:', error);
  console.error('Error stack:', error.stack);

  if (req.path.includes('google')) {
    const frontendUrl = frontendBaseUrl();
    return res.redirect(`${frontendUrl}/auth?error=google-auth-failed`);
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

module.exports = router;
