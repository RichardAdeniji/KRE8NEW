const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  console.warn('⚠️  WARNING: JWT_SECRET not set, using default (NOT SECURE FOR PRODUCTION)');
}

const SECRET_KEY = JWT_SECRET || 'your-secret-key-change-this-in-production';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required',
    });
  }

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token',
      });
    }
    req.user = user;
    next();
  });
};

/** Attach user when a valid token is present; never fail the request. */
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return next();
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (!err && user) req.user = user;
    next();
  });
};

function userIsStaff(payload) {
  if (!payload) return false;
  const role = String(payload.role || '').toLowerCase();
  const userType = String(payload.userType || '').toLowerCase();
  if (['admin', 'super_admin', 'moderator'].includes(role)) return true;
  if (['admin', 'super_admin'].includes(userType)) return true;
  return false;
}

function userIsCreative(payload) {
  if (!payload) return false;
  const userType = String(payload.userType || '').toLowerCase();
  return userType === 'creative' || userType === 'freelancer';
}

/** Drops product surface — staff + creative/freelancer. */
function userCanAccessDrops(payload) {
  return userIsStaff(payload) || userIsCreative(payload);
}

const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (!userIsStaff(req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Admin privileges required',
    });
  }

  next();
};

const requireDropsAccess = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (!userCanAccessDrops(req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Creator access required for Drops',
    });
  }

  next();
};

module.exports = {
  authenticateToken,
  optionalAuth,
  isAdmin,
  requireDropsAccess,
  userIsStaff,
  userIsCreative,
  userCanAccessDrops,
};
