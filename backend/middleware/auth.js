const jwt = require('jsonwebtoken');
const { findRecordById } = require('../utils/jsonStorage');
const User = require('../models/User');
const { getDBStatus } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'sketch_cafe_super_secret_jwt_key_2026_eval';

/**
 * Required Authentication Middleware
 * Enforces valid JWT token and attaches user information to req.user
 */
const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in or register to proceed.',
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;

    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session token. Please sign in again.',
      });
    }

    // Lookup user in MongoDB or JSON
    const dbStatus = getDBStatus();
    let user = null;

    if (dbStatus.connected) {
      try {
        user = await User.findById(decoded.id).select('-password');
      } catch (e) {
        user = null;
      }
    }

    if (!user) {
      user = await findRecordById('users.json', decoded.id);
    }

    if (!user) {
      // Demo / fallback user check
      if (decoded.email) {
        user = {
          id: decoded.id,
          _id: decoded.id,
          name: decoded.name || decoded.email.split('@')[0],
          email: decoded.email,
          phone: decoded.phone || '',
          role: decoded.role || 'customer',
        };
      } else {
        return res.status(401).json({
          success: false,
          message: 'User belonging to this token no longer exists.',
        });
      }
    }

    req.user = {
      id: user._id ? user._id.toString() : user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      role: user.role || 'customer',
    };

    next();
  } catch (error) {
    console.error('Auth Middleware Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication',
      error: error.message,
    });
  }
};

/**
 * Optional Authentication Middleware
 * Attaches user to req.user if token is present, but allows guest access if not
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
      } catch (e) {
        // Token invalid, proceed as guest
      }
    }
    next();
  } catch (error) {
    next();
  }
};

/**
 * Staff or Administrator Role Guard Middleware
 * Restricts route to users with 'staff' or 'admin' roles
 */
const requireStaffOrAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in to proceed.',
    });
  }

  const role = req.user.role || 'customer';
  if (role !== 'admin' && role !== 'staff') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Staff or administrator credentials required.',
    });
  }

  next();
};

module.exports = { requireAuth, optionalAuth, requireStaffOrAdmin };
