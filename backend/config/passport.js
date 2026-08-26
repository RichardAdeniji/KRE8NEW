const passport = require('passport');
const { PrismaClient } = require('@prisma/client');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const prisma = new PrismaClient();

async function generateUniqueUsername(email) {
  const localPart = (email.split('@')[0] || 'user')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20) || 'user';

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const suffix = attempt === 0 ? '' : String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${localPart}${suffix}`;
    const existing = await prisma.user.findFirst({
      where: {
        username: {
          equals: candidate,
          mode: 'insensitive'
        }
      },
      select: { id: true }
    });
    if (!existing) return candidate;
  }

  return `${localPart}${Date.now().toString(36).slice(-6)}`;
}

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

    const email = profile.emails[0].value;

    let user = await prisma.user.findUnique({
      where: { googleId: profile.id }
    });

    if (user) {
      console.log('Existing Google user found:', user.email);
      return done(null, user);
    }

    user = await prisma.user.findUnique({
      where: { email }
    });

    if (user) {
      console.log('Existing user with same email found, linking Google account:', user.email);
      user = await prisma.user.update({
        where: { id: user.id },
        data: { googleId: profile.id }
      });
      return done(null, user);
    }

    console.log('Creating new user from Google account:', email);
    const username = await generateUniqueUsername(email);
    const newUser = await prisma.user.create({
      data: {
        googleId: profile.id,
        fullName: profile.displayName || username,
        email,
        username,
        userType: null,
        agreeToTerms: true,
        profileComplete: false
      }
    });
    console.log('New user created successfully:', newUser.email);
    return done(null, newUser);
  } catch (error) {
    console.error('Google OAuth strategy error:', error);
    return done(error, null);
  }
}));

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
