const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const passport = require('passport');
const { PrismaClient } = require('@prisma/client');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Temporary endpoint to ensure all users have usernames - REMOVE AFTER USE
router.post('/fix-usernames', async (req, res) => {
  try {
    const prisma = new PrismaClient();
    
    // Find all users without usernames
    const usersWithoutUsername = await prisma.user.findMany({
      where: {
        OR: [
          { username: null },
          { username: '' }
        ]
      }
    });
    
    console.log(`Found ${usersWithoutUsername.length} users without usernames`);
    
    // Generate usernames for users who don't have them
    for (const user of usersWithoutUsername) {
      const baseUsername = user.fullName
        .toLowerCase()
        .replace(/\s+/g, '')
        .replace(/[^a-z0-9]/g, '');
      
      let username = baseUsername;
      let counter = 1;
      
      // Ensure username is unique
      while (await prisma.user.findUnique({ where: { username } })) {
        username = `${baseUsername}${counter}`;
        counter++;
      }
      
      await prisma.user.update({
        where: { id: user.id },
        data: { username }
      });
      
      console.log(`Updated user ${user.id} with username: ${username}`);
    }
    
    res.json({ 
      success: true, 
      message: `Fixed ${usersWithoutUsername.length} users without usernames` 
    });
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('Username fix error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Username fix failed',
      error: error.message 
    });
  }
});

// Temporary endpoint to regenerate Prisma client - REMOVE AFTER USE
router.post('/regenerate-client', async (req, res) => {
  try {
    // This will force Prisma to regenerate the client
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    // Test a simple query to ensure client works
    await prisma.user.count();
    
    res.json({ 
      success: true, 
      message: 'Prisma client regenerated successfully' 
    });
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('Client regeneration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Client regeneration failed',
      error: error.message 
    });
  }
});

// Temporary migration endpoint - REMOVE AFTER USE
router.post('/migrate', async (req, res) => {
  try {
    const prisma = new PrismaClient();
    
    // Execute raw SQL to add the portfolioLinks column
    await prisma.$executeRaw`ALTER TABLE users ADD COLUMN IF NOT EXISTS "portfolioLinks" JSONB`;
    
    res.json({ 
      success: true, 
      message: 'Database migration completed successfully' 
    });
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('Migration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Migration failed',
      error: error.message 
    });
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
    const prisma = req.prisma;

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

    // Create new user
    const user = await prisma.user.create({
      data: {
        fullName,
        username,
        email,
        phoneNumber,
        password: hashedPassword,
        userType,
        primarySkill,
        secondarySkill,
        agreeToTerms
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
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
    console.error('Registration error:', error);
    
    // Handle Prisma unique constraint violations
    if (error.code === 'P2002') {
      const field = error.meta?.target?.[0];
      if (field === 'email') {
        return res.status(400).json({ 
          success: false, 
          message: 'An account with this email already exists' 
        });
      } else if (field === 'username') {
        return res.status(400).json({ 
          success: false, 
          message: 'This username is already taken' 
        });
      }
    }
    
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Registration failed' 
    });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const prisma = req.prisma;

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        fullName: true,
        email: true,
        password: true,
        userType: true
        // portfolioLinks excluded - doesn't exist in database yet
      }
    });

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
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
      { userId: user.id, email: user.email },
      JWT_SECRET,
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
    const prisma = req.prisma;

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
      JWT_SECRET,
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
    console.error('Admin signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Admin Login
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const prisma = req.prisma;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is admin
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Account is suspended. Please contact support.'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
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
        role: user.role
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
