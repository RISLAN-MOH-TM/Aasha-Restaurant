/**
 * Category Management Routes
 * Handles CRUD operations for food categories.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

// All routes require authenticated admin access
router.use(authenticate, requireAdmin);

/**
 * GET /api/categories
 * List all categories with food items count
 */
router.get('/', async (req, res) => {
  try {
    const categories = await query.all(`
      SELECT c.*, COUNT(f.id) as item_count
      FROM categories c
      LEFT JOIN food_items f ON c.id = f.category_id
      GROUP BY c.id
      ORDER BY c.display_order ASC, c.name ASC
    `);

    res.json({
      success: true,
      categories
    });
  } catch (error) {
    console.error('[Categories List Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve categories.' });
  }
});

/**
 * POST /api/categories
 * Create new food category
 */
router.post('/', async (req, res) => {
  try {
    const { name, description, display_order } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }

    const cleanName = name.trim();

    // Check duplicate
    const existing = await query.get('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)', [cleanName]);
    if (existing) {
      return res.status(400).json({ success: false, message: 'A category with this name already exists.' });
    }

    const result = await query.run(
      'INSERT INTO categories (name, description, display_order) VALUES (?, ?, ?)',
      [cleanName, (description || '').trim(), Number(display_order) || 0]
    );

    const newCategory = await query.get('SELECT * FROM categories WHERE id = ?', [result.lastID]);

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category: newCategory
    });
  } catch (error) {
    console.error('[Create Category Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to create category.' });
  }
});

/**
 * PUT /api/categories/:id
 * Update category
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, display_order } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }

    const cleanName = name.trim();

    const current = await query.get('SELECT id, name FROM categories WHERE id = ?', [id]);
    if (!current) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    // Check duplicate name on other categories
    const duplicate = await query.get(
      'SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?',
      [cleanName, id]
    );
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'Another category with this name already exists.' });
    }

    await query.run(
      'UPDATE categories SET name = ?, description = ?, display_order = ? WHERE id = ?',
      [cleanName, (description || '').trim(), Number(display_order) || 0, id]
    );

    // Also update denormalized category_name in food_items
    await query.run('UPDATE food_items SET category_name = ? WHERE category_id = ?', [cleanName, id]);

    const updated = await query.get('SELECT * FROM categories WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Category updated successfully.',
      category: updated
    });
  } catch (error) {
    console.error('[Update Category Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to update category.' });
  }
});

/**
 * DELETE /api/categories/:id
 * Delete category (fails if food items are linked)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const current = await query.get('SELECT id, name FROM categories WHERE id = ?', [id]);
    if (!current) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    // Check if food items exist under this category
    const itemsRow = await query.get(
      'SELECT COUNT(*) as count FROM food_items WHERE category_id = ?',
      [id]
    );

    if (itemsRow && itemsRow.count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category "${current.name}" because it contains ${itemsRow.count} food items. Reassign or delete those items first.`
      });
    }

    await query.run('DELETE FROM categories WHERE id = ?', [id]);

    res.json({
      success: true,
      message: `Category "${current.name}" deleted successfully.`
    });
  } catch (error) {
    console.error('[Delete Category Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to delete category.' });
  }
});

module.exports = router;
