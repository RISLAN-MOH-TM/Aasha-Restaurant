/**
 * User Management Routes
 * Handles user listing, search/filter, user details with order history, edit, status toggle, and role assignment.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

// All routes require authenticated admin access
router.use(authenticate, requireAdmin);

/**
 * GET /api/users
 * List users with pagination, role filter, status filter, and search
 */
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const { search, role, status } = req.query;

    let conditions = ['1=1'];
    let params = [];

    if (search && search.trim()) {
      conditions.push('(LOWER(u.username) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.full_name) LIKE ? OR u.phone LIKE ?)');
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, term, `%${search.trim()}%`);
    }

    if (role && role !== 'all') {
      conditions.push('u.role = ?');
      params.push(role);
    }

    if (status && status !== 'all') {
      conditions.push('u.status = ?');
      params.push(status);
    }

    const whereClause = conditions.join(' AND ');

    // Total count
    const countRow = await query.get(
      `SELECT COUNT(*) as total FROM users u WHERE ${whereClause}`,
      params
    );
    const totalCount = countRow ? countRow.total : 0;
    const totalPages = Math.ceil(totalCount / limit) || 1;

    // Fetch user rows with their total order count and lifetime spend
    const rows = await query.all(
      `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.role, u.status, u.created_at,
              COUNT(o.id) as total_orders,
              COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as lifetime_spend
       FROM users u
       LEFT JOIN orders o ON u.id = o.user_id
       WHERE ${whereClause}
       GROUP BY u.id
       ORDER BY u.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages
      }
    });
  } catch (error) {
    console.error('[Users List Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve users.' });
  }
});

/**
 * GET /api/users/:id
 * Retrieve user profile and complete order history
 */
router.get('/:id', async (req, res) => {
  try {
    const user = await query.get(
      `SELECT id, username, email, full_name, phone, role, status, created_at, updated_at
       FROM users WHERE id = ?`,
      [req.params.id]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Retrieve full order history
    const orders = await query.all(
      `SELECT id, order_number, order_type, status, subtotal, discount, delivery_fee, tax,
              total_amount, payment_method, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY id DESC`,
      [user.id]
    );

    res.json({
      success: true,
      user,
      orderHistory: orders
    });
  } catch (error) {
    console.error('[Get User Details Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve user details.' });
  }
});

/**
 * PUT /api/users/:id
 * Edit user information and role
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, phone, role, status } = req.body;

    const existing = await query.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Email address is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check duplicate email
    const duplicate = await query.get(
      'SELECT id FROM users WHERE LOWER(email) = ? AND id != ?',
      [cleanEmail, id]
    );
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'Email is already used by another account.' });
    }

    const validRole = (role === 'admin') ? 'admin' : 'customer';
    const validStatus = (status === 'deactivated') ? 'deactivated' : 'active';

    // Prevent self-lockout: Admin cannot demote or deactivate their own active account
    if (existing.id === req.user.id) {
      if (validRole !== 'admin') {
        return res.status(400).json({
          success: false,
          message: 'Safety rule: You cannot demote your own account from admin role.'
        });
      }
      if (validStatus !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Safety rule: You cannot deactivate your own logged-in admin account.'
        });
      }
    }

    await query.run(
      `UPDATE users
       SET full_name = ?, email = ?, phone = ?, role = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [full_name.trim(), cleanEmail, (phone || '').trim(), validRole, validStatus, id]
    );

    const updated = await query.get(
      'SELECT id, username, email, full_name, phone, role, status, updated_at FROM users WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      message: `User account "${updated.username}" updated successfully.`,
      user: updated
    });
  } catch (error) {
    console.error('[Update User Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to update user account.' });
  }
});

/**
 * PATCH /api/users/:id/toggle-status
 * Toggle user status between active and deactivated
 */
router.patch('/:id/toggle-status', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await query.get('SELECT id, username, status FROM users WHERE id = ?', [id]);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Prevent self-lockout
    if (user.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Safety rule: You cannot deactivate your own administrator account.'
      });
    }

    const newStatus = user.status === 'active' ? 'deactivated' : 'active';
    await query.run(
      'UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Account "${user.username}" is now ${newStatus}.`,
      status: newStatus
    });
  } catch (error) {
    console.error('[Toggle Status Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to update account status.' });
  }
});

/**
 * DELETE /api/users/:id
 * Delete user account
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await query.get('SELECT id, username FROM users WHERE id = ?', [id]);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Prevent self-deletion
    if (user.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Safety rule: You cannot delete your own logged-in administrator account.'
      });
    }

    await query.run('DELETE FROM users WHERE id = ?', [id]);

    res.json({
      success: true,
      message: `User account "${user.username}" has been permanently deleted.`
    });
  } catch (error) {
    console.error('[Delete User Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to delete user account.' });
  }
});

module.exports = router;
