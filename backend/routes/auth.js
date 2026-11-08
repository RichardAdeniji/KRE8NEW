const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const passport = require('passport');
const { PrismaClient } = require('@prisma/client');
const { sanitizeUser } = require('../utils/userSanitizer');
const { sendAccountCreatedEmailSafe, sendPasswordResetEmailSafe } = require('../services/accountEmail');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  console.warn('WARNING: JWT_SECRET not set, using default (NOT SECURE FOR PRODUCTION)');
}

const SECRET_KEY = JWT_SECRET || 'your-secret-key-change-this-in-production';

/**
 * Product account classes:
 * - Creative — only class creatable via public signup
 * - admin / super_admin — staff only, never via this route
 */
const DEFAULT_PUBLIC_USER_TYPE = 'creative';
const PUBLIC_USER_TYPES = ['creative'];
const STAFF_USER_TYPES = ['admin', 'super_admin'];
const GENERIC_FORGOT_MESSAGE = 'If an account exists for that email, we sent a reset link.';
const RESET_TTL_MS = 30 * 60 * 1000;
const forgotAttempts = new Map();
// Current version of the legal documents users accept when they register.
// Bump this whenever the Terms of Service or Privacy Policy materially change.
const TERMS_VERSION = '2026-11-08';
// Consent flags are carried through the OAuth round-trip so we can record the
// 18+ confirmation and terms acceptance on accounts created via Google.
// Encoded as `kre8-consent:<age><terms>`, e.g. "kre8-consent:11".
const OAUTH_CONSENT_PREFIX = 'kre8-consent:';

const frontendBaseUrl = () => {
  const raw = process.env.FRONTEND_URL || 'http://localhost:3000';
  return String(raw).trim().replace(/^[\'"]|[\'"]$/g, '').replace(/\/+$/, '');
};

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function checkForgotRateLimit(key) {
  const now = Date.now();
  const last = forgotAttempts.get(key) || 0;
  if (now - last < 60 * 1000) return false;
  forgotAttempts.set(key, now);
  return true;
}

function isStrongPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^a-zA-Z0-9]/.test(password)
  );
}

router.get('/google', (req, res, next) => {
  const options = { scope: ['profile', 'email'] };
  const age = req.query.age === '1';
  const terms = req.query.terms === '1';
  if (age || terms) {
    options.state = `${OAUTH_CONSENT_PREFIX}${age ? '1' : '0'}${terms ? '1' : '0'}`;
  }
  passport.authenticate('google', options)(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const consentFlags = state.startsWith(OAUTH_CONSENT_PREFIX)
    ? state.slice(OAUTH_CONSENT_PREFIX.length)
    : '';
  const ageConfirmed = consentFlags[0] === '1';
  const termsConfirmed = consentFlags[1] === '1';

  passport.authenticate('google', { session: false, failureMessage: true }, async (err, user) => {
    const frontendUrl = frontendBaseUrl();

    if (err || !user) {
      const code = !user && !err ? 'no-user' : 'google-auth-failed';
      return res.redirect(`${frontendUrl}/auth?error=${code}`);
    }

    // Record the consents the user gave before starting the Google round-trip.
    const consentData = {};
    if (ageConfirmed && !user.ageVerifiedAt) {
      consentData.ageVerifiedAt = new Date();
    }
    if (termsConfirmed && !user.termsAcceptedAt) {
      consentData.termsAcceptedAt = new Date();
      consentData.termsVersion = TERMS_VERSION;
    }

    if (Object.keys(consentData).length > 0) {
      try {
        const prisma = req.prisma || new PrismaClient();
        user = await prisma.user.update({
          where: { id: user.id },
          data: consentData
        });
      } catch (consentError) {
        console.error('Failed to record OAuth consents for Google user:', consentError.message);
      }
    }

    try {
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, userType: user.userType },
        SECRET_KEY,
        { expiresIn: '7d' }
      );

      return res.redirect(`${frontendUrl}/auth/callback?token=${encodeURIComponent(token)}&success=true`);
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
    const { fullName, username, email, phoneNumber, password, primarySkill, secondarySkill, agreeToTerms, ageConfirmed } = req.body;
    const prisma = req.prisma || new PrismaClient();

    if (!email || !password || !username || !fullName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: email, password, username, and full name are required.'
      });
    }

    // Age gate: KRE8 is an 18+ platform. Enforced server-side so it cannot be
    // bypassed by calling the API directly.
    if (ageConfirmed !== true) {
      return res.status(400).json({
        success: false,
        message: 'You must confirm that you are 18 years of age or older to create an account.'
      });
    }

    // Consent gate: the user must have accepted the Terms of Service and
    // Privacy Policy. Enforced server-side so it cannot be bypassed.
    if (agreeToTerms !== true) {
      return res.status(400).json({
        success: false,
        message: 'You must agree to the Terms of Service and Privacy Policy to create an account.'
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

    // Always Creative. Never accept client-supplied userType (blocks admin elevation).
    if (req.body.userType && !PUBLIC_USER_TYPES.includes(req.body.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid account type. Only Creative accounts can be created through registration.'
      });
    }

    const finalUserType = DEFAULT_PUBLIC_USER_TYPE;
    const hashedPassword = await bcrypt.hash(password, 10);

    const isComplete = !!(fullName && finalUserType);

    const user = await prisma.user.create({
      data: {
        fullName,
        username,
        email,
        phoneNumber: phoneNumber || null,
        password: hashedPassword,
        userType: finalUserType,
        role: 'user',
        status: 'active',
        primarySkill: primarySkill || null,
        secondarySkill: secondarySkill || null,
        agreeToTerms: true,
        termsAcceptedAt: new Date(),
        termsVersion: TERMS_VERSION,
        ageVerifiedAt: new Date(),
        profileComplete: isComplete
      }
    });

    sendAccountCreatedEmailSafe(user);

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
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('Registration Error Details:', {
      message: error.message,
      code: error.code,
      meta: error.meta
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

    res.status(400).json({
      success: false,
      message: process.env.NODE_ENV === 'production'
        ? 'Registration failed'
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
      user: sanitizeUser(userWithoutPassword)
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

router.post('/forgot-password', async (req, res) => {
  const generic = {
    success: true,
    message: GENERIC_FORGOT_MESSAGE
  };

  try {
    const email = String(req.body?.email || '').trim();
    const prisma = req.prisma || new PrismaClient();
    const rateKey = `${req.ip || 'unknown'}:${email.toLowerCase()}`;

    if (!checkForgotRateLimit(rateKey)) {
      return res.json(generic);
    }

    if (!email) {
      return res.json(generic);
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user || (user.status && user.status !== 'active') || !user.password) {
      return res.json(generic);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: hashResetToken(rawToken),
        passwordResetExpires: new Date(Date.now() + RESET_TTL_MS)
      }
    });

    const resetUrl = `${frontendBaseUrl()}/reset-password?token=${rawToken}`;
    sendPasswordResetEmailSafe(user, resetUrl);

    return res.json(generic);
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.json(generic);
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body || {};
    const prisma = req.prisma || new PrismaClient();

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: 'This reset link is invalid or has expired.'
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters, a capital letter, a small letter, a number, and a special character'
      });
    }

    const tokenHash = hashResetToken(String(token));
    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: tokenHash,
        passwordResetExpires: { gt: new Date() }
      }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This reset link is invalid or has expired.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null
      }
    });

    return res.json({
      success: true,
      message: 'Password updated. You can sign in now.'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not reset password'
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

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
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

    if (!STAFF_USER_TYPES.includes(user.userType)) {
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
        role: user.role || 'admin'
      },
      SECRET_KEY,
      { expiresIn: '7d' }
    );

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
      message: 'Internal server error'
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
            in: STAFF_USER_TYPES
          }
        }
      });
      adminExists = adminCount > 0;
    } catch (prismaError) {
      const rawResult = await prisma.$queryRawUnsafe(`
        SELECT COUNT(*)::int as count FROM "users"
        WHERE "userType"::text IN ('admin', 'super_admin')
      `);
      adminExists = rawResult[0].count > 0;
    }

    res.json({ exists: adminExists });
  } catch (error) {
    res.json({ exists: true });
  }
});

router.use((error, req, res, next) => {
  console.error('Auth route error:', error);

  if (req.path.includes('google')) {
    const frontendUrl = frontendBaseUrl();
    return res.redirect(`${frontendUrl}/auth?error=google-auth-failed`);
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

module.exports = router;
