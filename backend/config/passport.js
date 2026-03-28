const passport = require('passport');
const { PrismaClient } = require('@prisma/client');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  console.warn('⚠️  WARNING: JWT_SECRET not set, using default (NOT SECURE FOR PRODUCTION)');
}

const SECRET_KEY = JWT_SECRET || 'your-secret-key-change-this-in-production';

// Google OAuth Strategy
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback',
  scope: ['profile', 'email']
}, async (accessToken, refreshToken, profile, done) => {
  try {
    console.log('Google OAuth profile received:', {
      id: profile.id,
      displayName: profile.displayName,
      email: profile.emails?.[0]?.value,
      hasEmail: !!profile.emails?.[0]?.value
    });

    if (!profile.emails || !profile.emails[0]) {
      console.error('No email found in Google profile');
      return done(new Error('Email is required from Google account'), null);
    }

    // Check if user already exists with Google ID
    let user = await prisma.user.findUnique({
      where: { googleId: profile.id }
    });

    if (user) {
      console.log('Existing Google user found:', user.email);
      // User exists, return user
      return done(null, user);
    } else {
      // Check if user exists with same email
      user = await prisma.user.findUnique({
        where: { email: profile.emails[0].value }
      });

      if (user) {
        console.log('Existing user with same email found, linking Google account:', user.email);
        // Link Google account to existing user
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId: profile.id }
        });
        return done(null, user);
      } else {
        console.log('Creating new user from Google account:', profile.emails[0].value);
        // Create new user
        const newUser = await prisma.user.create({
          data: {
            googleId: profile.id,
            fullName: profile.displayName,
            email: profile.emails[0].value,
            username: profile.emails[0].value.split('@')[0] + Math.floor(Math.random() * 1000),
            userType: 'professional', // Default user type
            agreeToTerms: true, // Assume user agrees via Google OAuth
            profileComplete: false,
            profilePicture: profile.photos && profile.photos[0] ? profile.photos[0].value : null
          }
        });
        console.log('New user created successfully:', newUser.email);
        return done(null, newUser);
      }
    }
  } catch (error) {
    console.error('Google OAuth strategy error:', error);
    return done(error, null);
  }
}));

// Serialize user for session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id }
    });
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;
