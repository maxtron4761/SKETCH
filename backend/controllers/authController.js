const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getDBStatus } = require('../config/database');
const {
  readRecords,
  appendRecord,
  findRecordById,
  updateRecordById,
} = require('../utils/jsonStorage');

const JSON_FILE = 'users.json';
const JWT_SECRET = process.env.JWT_SECRET || 'sketch_cafe_super_secret_jwt_key_2026_eval';

/**
 * Generate secure JWT token containing user identity
 */
const generateToken = (userId, email, role, name, phone) => {
  return jwt.sign(
    { id: userId, email, role, name, phone },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * Register a new user
 * POST /api/auth/register
 */
const register = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required fields.',
      });
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const cleanPhone = phone ? phone.trim() : '';
    const normalizedEmail = email.trim().toLowerCase();
    const dbStatus = getDBStatus();

    // Check for existing user by email
    let existingUser = null;
    if (dbStatus.connected) {
      existingUser = await User.findOne({ email: normalizedEmail });
    } else {
      const users = await readRecords(JSON_FILE);
      existingUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    }

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in.',
      });
    }

    // Secure password hashing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userData = {
      name: name.trim(),
      email: normalizedEmail,
      phone: cleanPhone,
      password: hashedPassword, // Hashed with bcrypt - NEVER stored as plain text
      role: 'customer',
    };

    // 1. Always persist to local JSON storage
    const jsonSaved = await appendRecord(JSON_FILE, userData);

    // 2. Persist to MongoDB Atlas if connected
    let mongoSaved = null;
    if (dbStatus.connected) {
      try {
        mongoSaved = await User.create({
          ...userData,
          _id: jsonSaved.id.startsWith('rec_') ? undefined : jsonSaved.id,
        });
      } catch (err) {
        console.warn('MongoDB user create notice:', err.message);
      }
    }

    const userId = mongoSaved ? mongoSaved._id.toString() : jsonSaved.id;
    const token = generateToken(userId, normalizedEmail, userData.role, userData.name, userData.phone);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully! Welcome to Sketch Cafe.',
      user: {
        id: userId,
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        role: userData.role,
        createdAt: jsonSaved.createdAt || new Date().toISOString(),
      },
      token,
    });
  } catch (error) {
    console.error('Error during registration:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during user registration',
      error: error.message,
    });
  }
};

/**
 * Sign In existing user
 * POST /api/auth/login
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const dbStatus = getDBStatus();

    let user = null;
    if (dbStatus.connected) {
      user = await User.findOne({ email: normalizedEmail });
    } else {
      const users = await readRecords(JSON_FILE);
      user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    }

    // Demo admin/staff fallback if DB is completely fresh
    if (!user && (normalizedEmail === 'admin@sketchcafe.com' || normalizedEmail === 'user@sketchcafe.com')) {
      if (password === 'sketch123') {
        const demoId = normalizedEmail.includes('admin') ? 'admin_demo_01' : 'user_demo_01';
        const role = normalizedEmail.includes('admin') ? 'admin' : 'customer';
        const token = generateToken(demoId, normalizedEmail, role, 'Demo Customer', '+91 9876543210');
        return res.status(200).json({
          success: true,
          message: 'Signed in successfully via demo account',
          user: {
            id: demoId,
            name: 'Demo Customer',
            email: normalizedEmail,
            phone: '+91 9876543210',
            role,
          },
          token,
        });
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password. Please check your credentials.',
      });
    }

    // Verify bcrypt hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const userId = user._id ? user._id.toString() : user.id;
    const token = generateToken(userId, user.email, user.role, user.name, user.phone || '');

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role || 'customer',
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (error) {
    console.error('Error during login:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message,
    });
  }
};

/**
 * Log out user (clears session on client)
 * POST /api/auth/logout
 */
const logout = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

/**
 * Get current authenticated user profile
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  try {
    // req.user is set by requireAuth middleware
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching user profile',
      error: error.message,
    });
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
};
