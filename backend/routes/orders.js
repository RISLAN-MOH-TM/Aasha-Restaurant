/**
 * Order Management Routes
 * Handles order listing, filtering by status, date & customer, lifecycle status updates, and cancellation.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

/**
 * POST /api/orders/public
 * Save a customer checkout order so it can be viewed by the owner via a short link
 */
router.post('/public', async (req, res) => {
  try {
    const {
      orderId,
      type,
      paymentMethod,
      items,
      subtotal,
      discount,
      deliveryFee,
      tax,
      total,
      customer
    } = req.body || {};

    if (!orderId || !customer?.name || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid order payload.' });
    }

    const orderType = (type || 'delivery').toLowerCase();
    const normalizedType = ['delivery', 'takeaway', 'dinein'].includes(orderType) ? orderType : 'delivery';

    const existing = await query.get('SELECT id FROM orders WHERE order_number = ?', [orderId]);
    if (!existing) {
      const insertOrder = await query.run(
        `INSERT INTO orders (
          order_number, customer_name, customer_email, customer_phone,
          order_type, delivery_address, status, subtotal, discount,
          delivery_fee, tax, total_amount, payment_method
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          customer.name,
          customer.email || 'guest@aasharestaurant.lk',
          customer.phone || '-',
          normalizedType,
          customer.address || '-',
          Number(subtotal) || 0,
          Number(discount) || 0,
          Number(deliveryFee) || 0,
          Number(tax) || 0,
          Number(total) || 0,
          paymentMethod || 'Cash on Delivery (LKR)'
        ]
      );

      for (const item of items) {
        const custParts = [];
        if (item.selectedSize?.name) custParts.push(`Size: ${item.selectedSize.name}`);
        if (Array.isArray(item.customizations) && item.customizations.length > 0) {
          custParts.push(item.customizations.map(c => c.name).join(', '));
        }
        const unitPrice = Number(item.unitPrice) || 0;
        const qty = Number(item.quantity) || 1;
        await query.run(
          `INSERT INTO order_items (order_id, item_name, unit_price, quantity, customizations, total_price)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [insertOrder.lastID, item.name, unitPrice, qty, custParts.join(' | '), unitPrice * qty]
        );
      }
    }

    return res.status(201).json({ success: true, orderId });
  } catch (error) {
    console.error('[Public Create Order Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to save order.' });
  }
});

/**
 * GET /api/orders/public/:orderNumber
 * Retrieve an order by order number for graphical bill & print view
 */
router.get('/public/:orderNumber', async (req, res) => {
  try {
    const order = await query.get(
      `SELECT order_number, customer_name, customer_phone, order_type, delivery_address,
              subtotal, discount, delivery_fee, tax, total_amount, payment_method, created_at, id
       FROM orders WHERE order_number = ?`,
      [req.params.orderNumber]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const items = await query.all(
      `SELECT item_name, unit_price, quantity, customizations
       FROM order_items WHERE order_id = ?`,
      [order.id]
    );

    return res.json({
      success: true,
      order: {
        orderId: order.order_number,
        date: order.created_at,
        type: order.order_type.charAt(0).toUpperCase() + order.order_type.slice(1),
        paymentMethod: order.payment_method,
        customer: {
          name: order.customer_name,
          phone: order.customer_phone,
          address: order.delivery_address
        },
        items: items.map(it => ({
          name: it.item_name,
          quantity: it.quantity,
          unitPrice: it.unit_price,
          selectedSize: null,
          customizations: it.customizations ? [{ name: it.customizations }] : []
        })),
        subtotal: order.subtotal,
        discount: order.discount,
        deliveryFee: order.delivery_fee,
        tax: order.tax,
        total: order.total_amount
      }
    });
  } catch (error) {
    console.error('[Public Get Order Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch order.' });
  }
});

// All routes below require authenticated admin access
router.use(authenticate, requireAdmin);

const VALID_STATUSES = ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];

/**
 * GET /api/orders
 * List orders with status filter, date range, search, and pagination
 */
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const { status, search, date_from, date_to } = req.query;

    let conditions = ['1=1'];
    let params = [];

    if (status && status !== 'all' && VALID_STATUSES.includes(status)) {
      conditions.push('o.status = ?');
      params.push(status);
    }

    if (search && search.trim()) {
      conditions.push(`(
        LOWER(o.order_number) LIKE ? OR 
        LOWER(o.customer_name) LIKE ? OR 
        LOWER(o.customer_email) LIKE ? OR 
        o.customer_phone LIKE ?
      )`);
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, term, `%${search.trim()}%`);
    }

    if (date_from) {
      conditions.push('date(o.created_at) >= date(?)');
      params.push(date_from);
    }

    if (date_to) {
      conditions.push('date(o.created_at) <= date(?)');
      params.push(date_to);
    }

    const whereClause = conditions.join(' AND ');

    // Total count
    const countRow = await query.get(
      `SELECT COUNT(*) as total FROM orders o WHERE ${whereClause}`,
      params
    );
    const totalCount = countRow ? countRow.total : 0;
    const totalPages = Math.ceil(totalCount / limit) || 1;

    // Fetch order rows
    const listQuery = `
      SELECT o.id, o.order_number, o.customer_name, o.customer_email, o.customer_phone,
             o.order_type, o.status, o.total_amount, o.payment_method, o.created_at,
             COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE ${whereClause}
      GROUP BY o.id
      ORDER BY o.id DESC
      LIMIT ? OFFSET ?
    `;

    const rows = await query.all(listQuery, [...params, limit, offset]);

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
    console.error('[Orders List Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve orders.' });
  }
});

/**
 * GET /api/orders/:id
 * Retrieve full order details including line items and customer info
 */
router.get('/:id', async (req, res) => {
  try {
    const order = await query.get(
      `SELECT o.*, u.username as registered_username
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [req.params.id]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Retrieve order items
    const items = await query.all(
      `SELECT id, food_item_id, item_name, unit_price, quantity, customizations, total_price
       FROM order_items
       WHERE order_id = ?`,
      [order.id]
    );

    res.json({
      success: true,
      order: {
        ...order,
        items
      }
    });
  } catch (error) {
    console.error('[Get Order Details Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve order details.' });
  }
});

/**
 * PATCH /api/orders/:id/status
 * Update order status through the lifecycle:
 * pending -> preparing -> out_for_delivery -> delivered, or cancelled
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Permitted values: ${VALID_STATUSES.join(', ')}`
      });
    }

    const order = await query.get('SELECT id, order_number, status FROM orders WHERE id = ?', [id]);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    await query.run(
      'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, id]
    );

    res.json({
      success: true,
      message: `Order ${order.order_number} status updated to "${status.replace(/_/g, ' ')}".`,
      newStatus: status
    });
  } catch (error) {
    console.error('[Update Order Status Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to update order status.' });
  }
});

/**
 * PATCH /api/orders/:id/cancel
 * Cancel order
 */
router.patch('/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const order = await query.get('SELECT id, order_number, status FROM orders WHERE id = ?', [id]);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.status === 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel an order that has already been delivered.'
      });
    }

    await query.run(
      'UPDATE orders SET status = "cancelled", updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      message: `Order ${order.order_number} has been cancelled.`
    });
  } catch (error) {
    console.error('[Cancel Order Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel order.' });
  }
});

module.exports = router;
