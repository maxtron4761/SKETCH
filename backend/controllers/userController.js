const User = require('../models/User');
const { getDBStatus } = require('../config/database');
const {
  findRecordById,
  updateRecordById,
} = require('../utils/jsonStorage');

const JSON_FILE = 'users.json';

/**
 * Get Profile of logged in user
 * GET /api/users/profile
 */
const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const dbStatus = getDBStatus();
    let user = null;

    if (dbStatus.connected) {
      try {
        user = await User.findById(userId).select('-password');
      } catch (e) {
        user = null;
      }
    }

    if (!user) {
      user = await findRecordById(JSON_FILE, userId);
      if (user) {
        // Exclude hashed password from response
        const { password, ...safeUser } = user;
        user = safeUser;
      }
    }

    if (!user) {
      // Fallback to token identity
      user = req.user;
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id ? user._id.toString() : user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role || 'customer',
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving user profile',
      error: error.message,
    });
  }
};

/**
 * Update Profile of logged in user
 * PUT /api/users/profile
 */
const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, phone } = req.body;

    if (!name && !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one field to update (name or phone).',
      });
    }

    const updatePayload = {};
    if (name) updatePayload.name = name.trim();
    if (phone !== undefined) updatePayload.phone = phone.trim();

    const dbStatus = getDBStatus();

    // 1. Update in local JSON
    const updatedJson = await updateRecordById(JSON_FILE, userId, updatePayload);

    // 2. Update in MongoDB if connected
    let updatedMongo = null;
    if (dbStatus.connected) {
      try {
        updatedMongo = await User.findByIdAndUpdate(userId, updatePayload, {
          new: true,
          runValidators: true,
        }).select('-password');
      } catch (mongoErr) {
        console.warn('MongoDB profile update notice:', mongoErr.message);
      }
    }

    const finalUser = updatedMongo || updatedJson;

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        id: finalUser._id ? finalUser._id.toString() : finalUser.id,
        name: finalUser.name,
        email: finalUser.email,
        phone: finalUser.phone || '',
        role: finalUser.role || 'customer',
        updatedAt: finalUser.updatedAt || new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating user profile',
      error: error.message,
    });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
};
