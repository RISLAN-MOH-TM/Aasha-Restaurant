/**
 * Food Management Routes
 * Handles full CRUD, search, category filtering, availability toggle, and pagination.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

/**
 * GET /api/foods/public
 * Read-only menu image data used by the customer-facing site.
 */
router.get('/public', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const foods = await query.all(
      'SELECT name, image_url FROM food_items'
    );
    res.json({ success: true, data: foods });
  } catch (error) {
    console.error('[Public Foods Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve menu items.' });
  }
});

// All routes require authenticated admin access
router.use(authenticate, requireAdmin);

/**
 * GET /api/foods
 * List foods with pagination, category filter, stock filter, and search
 */
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const { search, category_id, is_available, sort } = req.query;

    let conditions = ['1=1'];
    let params = [];

    if (search && search.trim()) {
      conditions.push('(LOWER(f.name) LIKE ? OR LOWER(f.description) LIKE ?)');
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term);
    }

    if (category_id && category_id !== 'all') {
      conditions.push('f.category_id = ?');
      params.push(parseInt(category_id));
    }

    if (is_available !== undefined && is_available !== '' && is_available !== 'all') {
      conditions.push('f.is_available = ?');
      params.push(is_available === '1' || is_available === 1 ? 1 : 0);
    }

    const whereClause = conditions.join(' AND ');

    // Sorting
    let orderBy = 'f.id DESC';
    if (sort === 'name-asc') orderBy = 'f.name ASC';
    else if (sort === 'name-desc') orderBy = 'f.name DESC';
    else if (sort === 'price-asc') orderBy = 'f.price ASC';
    else if (sort === 'price-desc') orderBy = 'f.price DESC';
    else if (sort === 'oldest') orderBy = 'f.id ASC';

    // Count total matching items
    const countQuery = `
      SELECT COUNT(*) as total
      FROM food_items f
      WHERE ${whereClause}
    `;
    const countRow = await query.get(countQuery, params);
    const totalCount = countRow ? countRow.total : 0;
    const totalPages = Math.ceil(totalCount / limit) || 1;

    // Fetch page rows
    const listQuery = `
      SELECT f.*, c.name as category_name
      FROM food_items f
      LEFT JOIN categories c ON f.category_id = c.id
      WHERE ${whereClause}
      ORDER BY ${orderBy}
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
    console.error('[Foods List Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve food items.' });
  }
});

/**
 * GET /api/foods/:id
 * Retrieve single food item
 */
router.get('/:id', async (req, res) => {
  try {
    const food = await query.get(
      `SELECT f.*, c.name as category_name 
       FROM food_items f 
       LEFT JOIN categories c ON f.category_id = c.id 
       WHERE f.id = ?`,
      [req.params.id]
    );

    if (!food) {
      return res.status(404).json({ success: false, message: 'Food item not found.' });
    }

    res.json({ success: true, food });
  } catch (error) {
    console.error('[Get Food Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve food item.' });
  }
});

/**
 * POST /api/foods
 * Create new food item
 */
router.post('/', async (req, res) => {
  try {
    const { name, description, price, category_id, is_available, image_url, prep_time } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Food item name is required.' });
    }

    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Valid price in LKR greater than zero is required.' });
    }

    if (!category_id) {
      return res.status(400).json({ success: false, message: 'Please select a valid category.' });
    }

    const category = await query.get('SELECT id, name FROM categories WHERE id = ?', [category_id]);
    if (!category) {
      return res.status(400).json({ success: false, message: 'Selected category does not exist.' });
    }

    const stockVal = (is_available === 1 || is_available === true || is_available === '1' || is_available === 'true') ? 1 : 0;

    const result = await query.run(
      `INSERT INTO food_items 
       (name, description, price, category_id, category_name, is_available, image_url, prep_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        (description || '').trim(),
        numPrice,
        category.id,
        category.name,
        stockVal,
        (image_url || '').trim(),
        (prep_time || '20-25 mins').trim()
      ]
    );

    const newFood = await query.get('SELECT * FROM food_items WHERE id = ?', [result.lastID]);

    res.status(201).json({
      success: true,
      message: `Food item "${newFood.name}" created successfully.`,
      food: newFood
    });
  } catch (error) {
    console.error('[Create Food Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to create food item.' });
  }
});

/**
 * PUT /api/foods/:id
 * Update food item
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, category_id, is_available, image_url, prep_time } = req.body;

    const existing = await query.get('SELECT id, name FROM food_items WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Food item not found.' });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Food item name is required.' });
    }

    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Valid price in LKR greater than zero is required.' });
    }

    const category = await query.get('SELECT id, name FROM categories WHERE id = ?', [category_id]);
    if (!category) {
      return res.status(400).json({ success: false, message: 'Selected category does not exist.' });
    }

    const stockVal = (is_available === 1 || is_available === true || is_available === '1' || is_available === 'true') ? 1 : 0;

    await query.run(
      `UPDATE food_items
       SET name = ?, description = ?, price = ?, category_id = ?, category_name = ?,
           is_available = ?, image_url = ?, prep_time = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        name.trim(),
        (description || '').trim(),
        numPrice,
        category.id,
        category.name,
        stockVal,
        (image_url || '').trim(),
        (prep_time || '20-25 mins').trim(),
        id
      ]
    );

    const updated = await query.get('SELECT * FROM food_items WHERE id = ?', [id]);

    res.json({
      success: true,
      message: `Food item "${updated.name}" updated successfully.`,
      food: updated
    });
  } catch (error) {
    console.error('[Update Food Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to update food item.' });
  }
});

/**
 * PATCH /api/foods/:id/toggle-stock
 * Quick toggle for in stock / out of stock
 */
router.patch('/:id/toggle-stock', async (req, res) => {
  try {
    const { id } = req.params;
    const food = await query.get('SELECT id, name, is_available FROM food_items WHERE id = ?', [id]);

    if (!food) {
      return res.status(404).json({ success: false, message: 'Food item not found.' });
    }

    const newStatus = food.is_available === 1 ? 0 : 1;
    await query.run(
      'UPDATE food_items SET is_available = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `"${food.name}" is now marked as ${newStatus === 1 ? 'In Stock' : 'Out of Stock'}.`,
      is_available: newStatus
    });
  } catch (error) {
    console.error('[Toggle Stock Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to toggle availability.' });
  }
});

/**
 * DELETE /api/foods/:id
 * Delete food item
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const food = await query.get('SELECT id, name FROM food_items WHERE id = ?', [id]);

    if (!food) {
      return res.status(404).json({ success: false, message: 'Food item not found.' });
    }

    await query.run('DELETE FROM food_items WHERE id = ?', [id]);

    res.json({
      success: true,
      message: `Food item "${food.name}" deleted successfully.`
    });
  } catch (error) {
    console.error('[Delete Food Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to delete food item.' });
  }
});

module.exports = router;
