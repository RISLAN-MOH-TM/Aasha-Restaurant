/**
 * Database Seed Script
 * Automatically provisions initial admin credentials, regular menu categories and foods, and sample orders.
 */

const bcrypt = require('bcryptjs');
const { query } = require('../config/db');

async function seedDatabase() {
  console.log('[Seed] Checking database initialization status...');

  // 1. Seed Default Administrator Account
  const existingAdmin = await query.get(
    'SELECT id, username, email FROM users WHERE username = ? OR email = ?',
    ['admin', 'admin@foodora.lk']
  );

  if (!existingAdmin) {
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash('admin123', saltRounds);

    await query.run(
      `INSERT INTO users (username, email, password_hash, full_name, phone, role, status)
       VALUES (?, ?, ?, ?, ?, 'admin', 'active')`,
      [
        'admin',
        'admin@foodora.lk',
        passwordHash,
        'System Administrator',
        '+94 81 223 4567'
      ]
    );
    console.log('[Seed] Default Admin account created: username="admin", email="admin@foodora.lk"');
  }

  // 2. Seed Default Customers (if none exist)
  const userCountRow = await query.get('SELECT COUNT(*) as count FROM users WHERE role = "customer"');
  if (userCountRow.count === 0) {
    const defaultCustomerPass = await bcrypt.hash('Password123!', 10);
    await query.run(
      `INSERT INTO users (username, email, password_hash, full_name, phone, role, status)
       VALUES 
       (?, ?, ?, ?, ?, 'customer', 'active'),
       (?, ?, ?, ?, ?, 'customer', 'active'),
       (?, ?, ?, ?, ?, 'customer', 'deactivated')`,
      [
        'kasun_j', 'kasun.jayasuriya@example.lk', defaultCustomerPass, 'Kasun Jayasuriya', '0771234567',
        'dilani_p', 'dilani.perera@example.lk', defaultCustomerPass, 'Dilani Perera', '0719876543',
        'nuwan_s', 'nuwan.silva@example.lk', defaultCustomerPass, 'Nuwan Silva', '0785551234'
      ]
    );
    console.log('[Seed] Sample customers seeded.');
  }

  // 3. Seed the System Food Categories
  const categories = [
    { name: 'Breads & Roti', description: 'Fresh Tawa & Tandoor Breads: Naan, Poori, Chapathi, Paratha', order: 1 },
    { name: 'Curries & Gravies', description: 'Aromatic Chicken Kuruma & Tangy Channa Masala', order: 2 },
    { name: 'Beverages & Drinks', description: 'Chilled Layered Faluda with Ice Cream & Basil Seeds', order: 3 }
  ];

  for (const cat of categories) {
    await query.run(
      'INSERT OR IGNORE INTO categories (name, description, display_order) VALUES (?, ?, ?)',
      [cat.name, cat.description, cat.order]
    );
  }

  // Remove discontinued specials while retaining historical order item snapshots.
  await query.run(
    `DELETE FROM food_items
     WHERE category_name = 'Daily Specials'
        OR category_id IN (SELECT id FROM categories WHERE name = 'Daily Specials')`
  );
  await query.run("DELETE FROM categories WHERE name = 'Daily Specials'");

  // 4. Seed regular menu items
  const foodCountRow = await query.get('SELECT COUNT(*) as count FROM food_items');
  if (foodCountRow.count === 0) {
    const allCategories = await query.all('SELECT id, name FROM categories');
    const catMap = {};
    allCategories.forEach(c => { catMap[c.name] = c.id; });

    const systemFoods = [
      { id: 'norm-faluda', name: 'Faluda', price: 350, cat: 'Beverages & Drinks', desc: 'Authentic layered chilled faluda drink crafted with fragrant rose syrup, vermicelli, sweet basil seeds (kas-kas), chilled creamy milk, and rich vanilla ice cream.', prepTime: '5 min', stock: 1, image: 'assets/images/faluda.jpg' },
      { id: 'norm-naan', name: 'Naan', price: 200, cat: 'Breads & Roti', desc: 'Soft, pillowy oven-baked tandoori flatbread brushed with pure melted butter, nigella seeds, and fresh coriander herbs.', prepTime: '8-10 min', stock: 1, image: 'assets/images/naan.jpg' },
      { id: 'norm-chicken-kurma', name: 'Chicken Kuruma', price: 250, cat: 'Curries & Gravies', desc: 'Tender chicken morsels gently simmered in a luscious white-gravy kuruma infused with cashew paste, coconut cream, green cardamom, and fresh curry leaves.', prepTime: '12-15 min', stock: 1, image: 'assets/images/chicken-kurma.jpg' },
      { id: 'norm-poori', name: 'Poori', price: 200, cat: 'Breads & Roti', desc: 'Golden, crisp, and delightfully puffed deep-fried wheat pooris served piping hot. Fluffy on the inside with a delicate crispy outer layer.', prepTime: '8-10 min', stock: 1, image: '' },
      { id: 'norm-channa-masala', name: 'Channa Masala', price: 350, cat: 'Curries & Gravies', desc: 'Plump chickpeas simmered in a rich, tangy onion-tomato gravy with roasted cumin, amchur (dry mango), ginger juliennes, and fresh green coriander.', prepTime: '10-12 min', stock: 1, image: 'assets/images/channa-masala.jpg' },
      { id: 'norm-chapathi', name: 'Chapathi', price: 200, cat: 'Breads & Roti', desc: 'Healthy, wholesome 100% whole wheat unleavened flatbread freshly toasted on a traditional tawa griddle until soft and tender.', prepTime: '6-8 min', stock: 1, image: 'assets/images/chapathi.jpg' },
      { id: 'norm-paratha', name: 'Paratha', price: 50, cat: 'Breads & Roti', desc: 'Crispy, multi-layered spiral griddled paratha with flaky buttery concentric circles, toasted golden brown on a hot skillet.', prepTime: '5-8 min', stock: 1, image: 'assets/images/paratha.jpg' },
    ];

    for (const f of systemFoods) {
      const catId = catMap[f.cat] || 1;
      await query.run(
        `INSERT INTO food_items (name, description, price, category_id, category_name, image_url, is_available, prep_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [f.name, f.desc, f.price, catId, f.cat, f.image || '', f.stock, f.prepTime || '15-20 min']
      );
    }
    console.log(`[Seed] Complete catalogue of ${systemFoods.length} system food items seeded successfully.`);
  }

  // 5. Seed Initial Orders (if empty)
  const orderCountRow = await query.get('SELECT COUNT(*) as count FROM orders');
  if (orderCountRow.count === 0) {
    const customer = await query.get('SELECT id FROM users WHERE username = "kasun_j"');
    const customerId = customer ? customer.id : null;

    const sampleOrders = [
      {
        number: 'ORD-7701',
        name: 'Kasun Jayasuriya',
        email: 'kasun.jayasuriya@example.lk',
        phone: '0771234567',
        type: 'delivery',
        address: '42 Dalada Veediya, Kandy',
        status: 'pending',
        subtotal: 3150.00,
        discount: 315.00,
        fee: 450.00,
        tax: 226.80,
        total: 3511.80,
        notes: 'Extra spicy chicken gravy please.',
        items: [
          { name: 'Chicken Kuruma', price: 1950.00, qty: 1 },
          { name: 'Naan', price: 1650.00, qty: 1 }
        ]
      },
      {
        number: 'ORD-7702',
        name: 'Dilani Perera',
        email: 'dilani.perera@example.lk',
        phone: '0719876543',
        type: 'delivery',
        address: '42 Dalada Veediya, Kandy',
        status: 'preparing',
        subtotal: 1500.00,
        discount: 0.00,
        fee: 450.00,
        tax: 120.00,
        total: 2070.00,
        notes: 'Ready in 20 minutes.',
        items: [
          { name: 'Naan', price: 200.00, qty: 4 },
          { name: 'Faluda', price: 350.00, qty: 1 },
          { name: 'Channa Masala', price: 350.00, qty: 1 }
        ]
      },
      {
        number: 'ORD-7703',
        name: 'Samantha Wickramasinghe',
        email: 'samantha.w@example.lk',
        phone: '0761122334',
        type: 'delivery',
        address: '15 Peradeniya Road, Kandy',
        status: 'out_for_delivery',
        subtotal: 4500.00,
        discount: 450.00,
        fee: 450.00,
        tax: 324.00,
        total: 4824.00,
        notes: 'Call on gate arrival.',
        items: [
          { name: 'Sri Lankan Crab Curry', price: 2850.00, qty: 1 },
          { name: 'Poori', price: 2450.00, qty: 1 }
        ]
      },
      {
        number: 'ORD-7698',
        name: 'Ruwan Fernando',
        email: 'ruwan.f@example.lk',
        phone: '0754433221',
        type: 'delivery',
        address: '18 Dalada Veediya, Kandy',
        status: 'delivered',
        subtotal: 950.00,
        discount: 0.00,
        fee: 450.00,
        tax: 76.00,
        total: 1476.00,
        notes: 'Lunch order.',
        items: [
          { name: 'Naan', price: 200.00, qty: 4 },
          { name: 'Paratha', price: 50.00, qty: 3 }
        ]
      }
    ];

    for (const ord of sampleOrders) {
      const orderRes = await query.run(
        `INSERT INTO orders 
         (order_number, user_id, customer_name, customer_email, customer_phone, order_type, delivery_address, status, subtotal, discount, delivery_fee, tax, total_amount, payment_method, special_notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ord.number, customerId, ord.name, ord.email, ord.phone, ord.type, ord.address,
          ord.status, ord.subtotal, ord.discount, ord.fee, ord.tax, ord.total, 'Cash on Delivery (LKR)', ord.notes
        ]
      );

      for (const it of ord.items) {
        await query.run(
          `INSERT INTO order_items (order_id, item_name, unit_price, quantity, total_price)
           VALUES (?, ?, ?, ?, ?)`,
          [orderRes.lastID, it.name, it.price, it.qty, it.price * it.qty]
        );
      }
    }
    console.log('[Seed] Sample orders and order items seeded successfully.');
  }
}

module.exports = { seedDatabase };

