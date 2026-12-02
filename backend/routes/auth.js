/**
 * Authentication Routes
 * Handles admin login via email or username, session validation, and password changes.
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { authenticate, requireAdmin, JWT_SECRET } = require('../middleware/auth');

/**
 * POST /api/auth/login
 * Accepts email OR username + password
 */
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your username or email address and password.'
      });
    }

    const cleanId = identifier.trim().toLowerCase();

    // Query user by email OR username (case-insensitive)
    const user = await query.get(
      `SELECT id, username, email, password_hash, full_name, role, status
       FROM users
       WHERE LOWER(username) = ? OR LOWER(email) = ?`,
      [cleanId, cleanId]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. No account found with the provided username or email.'
      });
    }

    // Verify bcrypt password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Password is incorrect.'
      });
    }

    // Strict Admin Portal Check: Only 'admin' role can log into this panel
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access restricted: Only authorized administrator accounts may log into this portal.'
      });
    }

    // Check status
    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your administrator account has been deactivated. Please contact the system owner.'
      });
    }

    // Sign JWT token
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('[Login Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error processing your login request.'
    });
  }
});

/**
 * GET /api/auth/me
 * Retrieves current authenticated admin profile
 */
router.get('/me', authenticate, requireAdmin, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

/**
 * POST /api/auth/change-password
 * Allows the admin to change their default credentials
 */
router.post('/change-password', authenticate, requireAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.'
      });
    }

    const user = await query.get('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password does not match.'
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await query.run(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newHash, req.user.id]
    );

    return res.json({
      success: true,
      message: 'Password updated successfully. Remember to use the new password on next login.'
    });
  } catch (error) {
    console.error('[Change Password Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating password.'
    });
  }
});

module.exports = router;
