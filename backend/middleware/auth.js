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
  return String(payload.userType || '').toLowerCase() === 'creative';
}

/** Drops product surface: staff ops + creative accounts. */
function userCanAccessDrops(payload) {
  return userIsStaff(payload) || userIsCreative(payload);
}

/** Strict admin/staff only (sales admin, platform tools). */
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

/** Staff or creative — Drops feed, publish, library, wallet. */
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
      message: 'Drops is available to creative accounts and staff only',
    });
  }

  next();
};

module.exports = {
  authenticateToken,
  isAdmin,
  requireDropsAccess,
  userIsStaff,
  userIsCreative,
  userCanAccessDrops,
};
