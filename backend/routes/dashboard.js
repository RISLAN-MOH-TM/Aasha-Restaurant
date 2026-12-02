/**
 * Dashboard Overview API Route
 * Provides real-time metrics, revenue totals, status breakdowns, and recent orders.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.get('/metrics', authenticate, requireAdmin, async (req, res) => {
  try {
    // 1. Total orders count
    const totalOrdersRow = await query.get('SELECT COUNT(*) as count FROM orders');
    const totalOrders = totalOrdersRow.count;

    // 2. Pending orders count (needs urgent kitchen attention)
    const pendingOrdersRow = await query.get('SELECT COUNT(*) as count FROM orders WHERE status = "pending"');
    const pendingOrders = pendingOrdersRow.count;

    // 3. Preparing orders count
    const preparingOrdersRow = await query.get('SELECT COUNT(*) as count FROM orders WHERE status = "preparing"');
    const preparingOrders = preparingOrdersRow.count;

    // 4. Out for delivery count
    const outForDeliveryRow = await query.get('SELECT COUNT(*) as count FROM orders WHERE status = "out_for_delivery"');
    const outForDelivery = outForDeliveryRow.count;

    // 5. Total revenue (sum of non-cancelled orders)
    const revenueRow = await query.get(
      'SELECT SUM(total_amount) as revenue FROM orders WHERE status != "cancelled"'
    );
    const totalRevenue = revenueRow.revenue || 0;

    // 6. Active users count
    const activeUsersRow = await query.get(
      'SELECT COUNT(*) as count FROM users WHERE status = "active"'
    );
    const activeUsers = activeUsersRow.count;

    // 7. Out of stock foods count
    const outOfStockRow = await query.get(
      'SELECT COUNT(*) as count FROM food_items WHERE is_available = 0'
    );
    const outOfStockFoods = outOfStockRow.count;

    // 8. Order status breakdown
    const statusRows = await query.all(
      'SELECT status, COUNT(*) as count FROM orders GROUP BY status'
    );
    const statusBreakdown = {
      pending: 0,
      preparing: 0,
      out_for_delivery: 0,
      delivered: 0,
      cancelled: 0
    };
    statusRows.forEach(r => {
      statusBreakdown[r.status] = r.count;
    });

    // 9. Recent 6 orders
    const recentOrders = await query.all(`
      SELECT id, order_number, customer_name, customer_phone, order_type,
             status, total_amount, created_at
      FROM orders
      ORDER BY id DESC
      LIMIT 6
    `);

    // 10. Top selling food items
    const topFoods = await query.all(`
      SELECT item_name, SUM(quantity) as total_sold, SUM(total_price) as gross_revenue
      FROM order_items
      GROUP BY item_name
      ORDER BY total_sold DESC
      LIMIT 5
    `);

    return res.json({
      success: true,
      data: {
        totalOrders,
        pendingOrders,
        preparingOrders,
        outForDelivery,
        totalRevenue,
        activeUsers,
        outOfStockFoods,
        statusBreakdown,
        recentOrders,
        topFoods
      }
    });
  } catch (error) {
    console.error('[Dashboard Metrics Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve dashboard overview metrics.'
    });
  }
});

module.exports = router;
