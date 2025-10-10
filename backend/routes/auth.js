const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const passport = require('passport');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Check if email exists
router.get('/check-email', async (req, res) => {
  try {
    const { email } = req.query;
    const prisma = req.prisma;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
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
      where: { username }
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
      where: { email }
    });

    if (existingEmail) {
      return res.status(400).json({ 
        success: false, 
        message: 'An account with this email already exists' 
      });
    }

    // Check if username already exists
    const existingUsername = await prisma.user.findUnique({
      where: { username }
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
      where: { email }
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

module.exports = router;
