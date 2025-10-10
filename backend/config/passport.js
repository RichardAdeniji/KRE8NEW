const passport = require('passport');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Serialize user for session (not used in JWT but required by Passport)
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
