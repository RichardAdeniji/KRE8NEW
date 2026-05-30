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

// Add environment variable checking
console.log('Environment variables check:', {
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ? 'SET' : 'MISSING',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? 'SET' : 'MISSING',
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,
  FRONTEND_URL: process.env.FRONTEND_URL,
  JWT_SECRET: process.env.JWT_SECRET ? 'SET' : 'MISSING'
});

// Google OAuth Routes
router.get('/google', (req, res, next) => {
  console.log('Google OAuth initiation - Request URL:', req.originalUrl);
  console.log('Google OAuth initiation - Headers:', req.headers);
  console.log('Google OAuth initiation - Environment:', {
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ? 'SET' : 'MISSING',
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? 'SET' : 'MISSING',
    GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL
  });
  
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

router.get('/google/callback', 
  passport.authenticate('google', { 
    failureRedirect: '/login?error=google-auth-failed',
    failureMessage: true 
  }),
  async (req, res) => {
    try {
      console.log('Google OAuth callback - User authenticated:', req.user);
      
      if (!req.user) {
        console.error('No user in request after Google authentication');
        return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/#/login?error=no-user`);
      }

      // Generate JWT token for the authenticated user
      const token = jwt.sign(
        { userId: req.user.id, email: req.user.email },
        SECRET_KEY,
        { expiresIn: '7d' }
      );

      console.log('Generated JWT token for user:', req.user.email);

      // Redirect to frontend with token
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const redirectUrl = `${frontendUrl}/#/auth/callback?token=${token}&success=true`;
      console.log('Redirecting to:', redirectUrl);
      
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Google OAuth callback error:', error);
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/#/login?error=auth-failed`);
    }
  }
);

// Auth callback endpoint for frontend to handle token
router.get('/callback', (req, res) => {
  const { token, success } = req.query;
  
  if (success && token) {
    // Store token in localStorage via HTML response
    res.send(`
      <html>
        <head>
          <title>Authentication Successful</title>
          <script>
            localStorage.setItem('kre8_token', '${token}');
            window.location.href = '/profile';
          </script>
        </head>
        <body>
          <p>Authentication successful! Redirecting...</p>
        </body>
      </html>
    `);
  } else {
    res.redirect('/login?error=auth-failed');
  }
});

// Check if email exists
router.get('/check-email', async (req, res) => {
  try {
    const { email } = req.query;
    const prisma = req.prisma;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true
        // Only check existence, exclude portfolioLinks
      }
    });

    res.json({ exists: !!existingUser });
  } catch (error) {
    console.error('Error checking email:', error);
    res.status(500).json({ success: false, message: 'Error checking email' });
  }
});

// Check if username exists
router.get('/check-username', async (req, res) => {
  try {
    const { username } = req.query;
    const prisma = req.prisma;

    if (!username) {
      return res.status(400).json({ success: false, message: 'Username is required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true
        // Only check existence, exclude portfolioLinks
      }
    });

    res.json({ exists: !!existingUser });
  } catch (error) {
    console.error('Error checking username:', error);
    res.status(500).json({ success: false, message: 'Error checking username' });
  }
});

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { fullName, username, email, phoneNumber, password, userType, primarySkill, secondarySkill, agreeToTerms } = req.body;
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    // Log request body for debugging
    console.log('Registration attempt:', { 
      email, 
      username, 
      userType, 
      hasPassword: !!password,
      agreeToTerms 
    });

    // Basic validation
    if (!email || !password || !username || !fullName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: email, password, username, and full name are required.'
      });
    }

    // Check if email already exists
    const existingEmail = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true
        // Only check existence, exclude portfolioLinks
      }
    });

    if (existingEmail) {
      return res.status(400).json({ 
        success: false, 
        message: 'An account with this email already exists' 
      });
    }

    // Check if username already exists
    const existingUsername = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true
        // Only check existence, exclude portfolioLinks
      }
    });

    if (existingUsername) {
      return res.status(400).json({ 
        success: false, 
        message: 'This username is already taken' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if this is the first admin and assign super_admin role
    let finalUserType = userType;
    let finalRole = 'user';
    let finalStatus = 'active';

    if (userType === 'admin') {
      try {
        const existingAdmins = await prisma.user.count({
          where: {
            userType: {
              in: ['admin', 'super_admin']
            }
          }
        });
        
        if (existingAdmins === 0) {
          finalUserType = 'super_admin';
          finalRole = 'admin';
          console.log('👑 Creating first super admin:', email);
        } else {
          finalRole = 'admin';
          console.log('🛡️ Creating secondary admin:', email);
        }
      } catch (adminCheckError) {
        console.error('⚠️ Admin check failed, trying fallback:', adminCheckError.message);
        // Fallback: If enum check fails, just assign as admin and continue
        finalUserType = 'admin';
        finalRole = 'admin';
      }
    }

    // Create new user
    console.log('📝 Attempting user creation:', {
      fullName,
      username,
      email,
      userType: finalUserType,
      role: finalRole,
      status: finalStatus
    });

    // Check profile completion criteria for new users
    const isComplete = !!(
      fullName &&
      phoneNumber &&
      primarySkill &&
      secondarySkill &&
      finalUserType // since userType is selected during signup
    ) || userType === 'admin'; // Admins are considered complete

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

// If user is a company, create a Company record linked to the user
    if (user.userType === 'company') {
      try {
        await prisma.company.create({
          data: {
            companyName: fullName,
            user: { connect: { id: user.id } }
          }
        });
      } catch (e) {
        console.error('Company creation error:', e);
      }
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, userType: user.userType },
      SECRET_KEY,
      { expiresIn: '7d' }
    );

    // Remove password from response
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
    
    // Handle Prisma unique constraint violations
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

    // Handle Prisma enum/validation errors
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

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const prisma = req.prisma || new PrismaClient();

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // Block suspended/inactive accounts
    if (user.status && user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: user.status === 'suspended'
          ? 'Your account has been suspended. Please contact support.'
          : 'Your account is not active. Please contact support.'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, userType: user.userType },
      SECRET_KEY,
      { expiresIn: '7d' }
    );

    // Remove password from response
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

// Admin Signup
router.post('/admin/signup', async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    // Validation
    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, and password are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Create username from full name
    const username = fullName.toLowerCase()
      .replace(/\s+/g, '')
      .replace(/[^a-z0-9]/g, '') + Math.floor(Math.random() * 1000);

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create admin user
    const adminUser = await prisma.user.create({
      data: {
        fullName,
        username,
        email,
        password: hashedPassword,
        userType: 'professional',
        role: 'admin',
        status: 'active',
        profileComplete: true,
        primarySkill: 'Platform Administration',
        secondarySkill: 'User Management',
        location: 'Lagos, Nigeria',
        bio: 'Platform administrator responsible for managing users, content, and platform operations.',
        agreeToTerms: true
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: adminUser.id, 
        email: adminUser.email,
        role: adminUser.role
      },
      SECRET_KEY,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      token,
      user: {
        id: adminUser.id,
        fullName: adminUser.fullName,
        email: adminUser.email,
        role: adminUser.role
      }
    });
  } catch (error) {
    console.error('Admin signup error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Internal server error: ' + (error.message || 'Unknown error')
    });
  }
});

// Admin Login
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Log login attempt
    console.log('Admin login attempt for:', email);

    // Find user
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

    // Block suspended/inactive accounts
    if (user.status && user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: user.status === 'suspended'
          ? 'This admin account has been suspended.'
          : 'This admin account is not active.'
      });
    }

    // Check if user is admin or super admin
    console.log('User found, checking userType:', user.userType);
    if (!['admin', 'super_admin'].includes(user.userType)) {
      console.log('Admin login failed: Access denied for type -', user.userType);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      console.log('Admin login failed: Invalid password for -', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate JWT token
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

// Check if admin exists
router.get('/check-admin', async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = req.prisma || new PrismaClient();
    
    // Check if there are any users with admin-related types
    // Using raw query as a fallback if the enum mapping fails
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
      // Fallback to raw query if enum values are mismatched in Prisma client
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
    // If everything fails, return true to hide admin signup for safety
    res.json({
      exists: true,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Error handling middleware for auth routes
router.use((error, req, res, next) => {
  console.error('Auth route error:', error);
  console.error('Error stack:', error.stack);
  
  // If this is a Google OAuth error, redirect with error info
  if (req.path.includes('google')) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return res.redirect(`${frontendUrl}/#/login?error=google-auth-failed&details=${encodeURIComponent(error.message)}`);
  }
  
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

module.exports = router;
