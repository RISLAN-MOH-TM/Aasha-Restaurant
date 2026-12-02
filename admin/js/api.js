/**
 * FOODORA Admin - Core API Client & Shared UI Helpers
 * Handles JWT token injection, 401/403 authorization checks, toasts, modals, formatting.
 */

const API_BASE = '/api';
const TOKEN_KEY = 'foodora_admin_token';
const USER_KEY = 'foodora_admin_user';

// Auth State Helpers
function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Remove the shared site session only when it is a stale admin session.
// This prevents the login page from bouncing back to the admin portal after logout.
function clearStaleAdminSiteSession() {
  try {
    const raw = localStorage.getItem('foodora_current_user');
    if (raw) {
      const siteUser = JSON.parse(raw);
      if (siteUser && siteUser.role === 'admin') {
        localStorage.removeItem('foodora_current_user');
      }
    }
  } catch (e) {
    localStorage.removeItem('foodora_current_user');
  }
}

// Immediate route protection
function checkAuth() {
  const token = getAuthToken();
  const user = getStoredUser();

  if (!token || !user || user.role !== 'admin') {
    clearAuthSession();
    clearStaleAdminSiteSession();
    window.location.replace('../login.html');
    return false;
  }
  return true;
}

function logout() {
  clearAuthSession();
  // Also end the shared customer/site session so the login page does not redirect back.
  localStorage.removeItem('foodora_current_user');
  sessionStorage.removeItem('foodora_redirect_after_login');
  window.location.replace('../login.html');
}

/**
 * Universal Fetch API with Auth Header, Backend Connection & System Data Fallback
 */
async function fetchApi(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    // Handle authentication expiration or role violation
    if (res.status === 401 || res.status === 403) {
      const data = await res.json().catch(() => ({}));
      showToast(data.message || 'Session expired or unauthorized. Please log in again.', 'error');
      setTimeout(() => {
        clearAuthSession();
        clearStaleAdminSiteSession();
        window.location.replace('../login.html');
      }, 1500);
      throw new Error(data.message || 'Unauthorized');
    }

    const data = await res.json();
    return data;
  } catch (err) {
    // If backend is offline or unreachable, fall back to System Data in LocalStorage
    return handleLocalSystemData(endpoint, options);
  }
}

/**
 * System Data Store & Mock API Engine (Dual Mode)
 * Provides the regular menu, registered users, and orders when the backend is offline.
 */
const LocalSystemData = {
  checkVersion() {
    const ver = localStorage.getItem('foodora_admin_data_ver');
    if (ver === 'v2.0-specials') {
      const categories = JSON.parse(localStorage.getItem('foodora_admin_categories') || '[]');
      const foods = JSON.parse(localStorage.getItem('foodora_admin_foods') || '[]');
      localStorage.setItem(
        'foodora_admin_categories',
        JSON.stringify(categories.filter(category => category.name !== 'Daily Specials'))
      );
      localStorage.setItem(
        'foodora_admin_foods',
        JSON.stringify(foods.filter(food => food.category_name !== 'Daily Specials'))
      );
    }

    if (ver !== 'v3.0-normal-menu') {
      if (ver !== 'v2.0-specials') {
        localStorage.removeItem('foodora_admin_categories');
        localStorage.removeItem('foodora_admin_foods');
      }
      localStorage.setItem('foodora_admin_data_ver', 'v3.0-normal-menu');
    }
  },

  getCategories() {
    this.checkVersion();
    let cats = localStorage.getItem('foodora_admin_categories');
    if (!cats) {
      const defaultCats = [
        { id: 1, name: 'Breads & Roti', description: 'Fresh Tawa & Tandoor Breads: Naan, Poori, Chapathi, Paratha', display_order: 1 },
        { id: 2, name: 'Curries & Gravies', description: 'Aromatic Chicken Kuruma & Tangy Channa Masala', display_order: 2 },
        { id: 3, name: 'Beverages & Drinks', description: 'Chilled Layered Faluda with Ice Cream & Basil Seeds', display_order: 3 }
      ];
      localStorage.setItem('foodora_admin_categories', JSON.stringify(defaultCats));
      return defaultCats;
    }
    return JSON.parse(cats);
  },

  getFoods() {
    this.checkVersion();
    let foods = localStorage.getItem('foodora_admin_foods');
    if (!foods) {
      const cats = this.getCategories();
      const catMap = {};
      cats.forEach(c => { catMap[c.name] = c.id; });

      let source = (typeof FOODORA_PRODUCTS !== 'undefined' && Array.isArray(FOODORA_PRODUCTS)) ? FOODORA_PRODUCTS : [];
      let defaultFoods = source.map((p, idx) => ({
        id: idx + 1,
        name: p.name,
        description: p.description || '',
        price: p.price,
        category_id: catMap[p.category] || 1,
        category_name: p.category,
        is_available: p.isAvailable === false ? 0 : 1,
        prep_time: p.prepTime || '15-20 min',
        image_url: p.image || ''
      }));

      localStorage.setItem('foodora_admin_foods', JSON.stringify(defaultFoods));
      return defaultFoods;
    }
    return JSON.parse(foods);
  },

  saveFoods(foods) {
    localStorage.setItem('foodora_admin_foods', JSON.stringify(foods));
  },

  saveCategories(cats) {
    localStorage.setItem('foodora_admin_categories', JSON.stringify(cats));
  },

  getUsers() {
    let users = localStorage.getItem('foodora_users');
    let list = users ? JSON.parse(users) : [];
    if (!list.some(u => u.username === 'admin' || u.role === 'admin')) {
      list.unshift({
        id: 1,
        username: 'admin',
        full_name: 'System Administrator',
        email: 'admin@aasha.lk',
        phone: '+94 81 223 4567',
        role: 'admin',
        status: 'active',
        created_at: new Date().toISOString()
      });
    }
    if (!list.some(u => u.username === 'kasun_j' || u.email === 'kasun.jayasuriya@example.lk')) {
      list.push({
        id: 2,
        username: 'kasun_j',
        full_name: 'Kasun Jayasuriya',
        email: 'kasun.jayasuriya@example.lk',
        phone: '0771234567',
        role: 'customer',
        status: 'active',
        created_at: '2026-11-20T10:00:00Z'
      });
    }
    localStorage.setItem('foodora_users', JSON.stringify(list));
    return list;
  },

  saveUsers(users) {
    localStorage.setItem('foodora_users', JSON.stringify(users));
  },

  getOrders() {
    let orders = localStorage.getItem('foodora_orders');
    let list = orders ? JSON.parse(orders) : [];
    if (list.length === 0) {
      list = [
        {
          id: 1,
          order_number: 'ORD-7701',
          customer_name: 'Kasun Jayasuriya',
          customer_email: 'kasun.jayasuriya@example.lk',
          customer_phone: '0771234567',
          order_type: 'delivery',
          delivery_address: '42 Dalada Veediya, Kandy',
          status: 'pending',
          subtotal: 3600.00,
          discount: 360.00,
          delivery_fee: 450.00,
          tax: 259.20,
          total_amount: 3949.20,
          payment_method: 'Cash on Delivery (LKR)',
          special_notes: 'Extra spicy chicken gravy please.',
          created_at: new Date(Date.now() - 15 * 60000).toISOString(),
          items: [
            { item_name: 'Chicken Kuruma', unit_price: 1950, quantity: 1, total_price: 1950 },
            { item_name: 'Naan', unit_price: 1650, quantity: 1, total_price: 1650 }
          ]
        },
        {
          id: 2,
          order_number: 'ORD-7702',
          customer_name: 'Dilani Perera',
          customer_email: 'dilani.perera@example.lk',
          customer_phone: '0719876543',
          order_type: 'delivery',
          delivery_address: '42 Dalada Veediya, Kandy',
          status: 'preparing',
          subtotal: 1500.00,
          discount: 0.00,
          delivery_fee: 450.00,
          tax: 120.00,
          total_amount: 2070.00,
          payment_method: 'Cash on Delivery (LKR)',
          special_notes: 'Pack seeni sambol in separate container.',
          created_at: new Date(Date.now() - 40 * 60000).toISOString(),
          items: [
            { item_name: 'Naan', unit_price: 200, quantity: 4, total_price: 800 },
            { item_name: 'Faluda', unit_price: 350, quantity: 1, total_price: 350 },
            { item_name: 'Channa Masala', unit_price: 350, quantity: 1, total_price: 350 }
          ]
        },
        {
          id: 3,
          order_number: 'ORD-7703',
          customer_name: 'Samantha Wickramasinghe',
          customer_email: 'samantha.w@example.lk',
          customer_phone: '0761122334',
          order_type: 'delivery',
          delivery_address: '15 Peradeniya Road, Kandy',
          status: 'out_for_delivery',
          subtotal: 5300.00,
          discount: 530.00,
          delivery_fee: 450.00,
          tax: 381.60,
          total_amount: 5601.60,
          payment_method: 'Cash on Delivery (LKR)',
          special_notes: 'Call on gate arrival.',
          created_at: new Date(Date.now() - 80 * 60000).toISOString(),
          items: [
            { item_name: 'Sri Lankan Crab Curry', unit_price: 2850, quantity: 1, total_price: 2850 },
            { item_name: 'Poori', unit_price: 2450, quantity: 1, total_price: 2450 }
          ]
        },
        {
          id: 4,
          order_number: 'ORD-7698',
          customer_name: 'Ruwan Fernando',
          customer_email: 'ruwan.f@example.lk',
          customer_phone: '0754433221',
          order_type: 'delivery',
          delivery_address: '18 Dalada Veediya, Kandy',
          status: 'delivered',
          subtotal: 950.00,
          discount: 0.00,
          delivery_fee: 450.00,
          tax: 76.00,
          total_amount: 1476.00,
          payment_method: 'Cash on Delivery (LKR)',
          special_notes: 'Lunch order.',
          created_at: new Date(Date.now() - 180 * 60000).toISOString(),
          items: [
            { item_name: 'Naan', unit_price: 200, quantity: 4, total_price: 800 },
            { item_name: 'Paratha', unit_price: 50, quantity: 3, total_price: 150 }
          ]
        }
      ];
      localStorage.setItem('foodora_orders', JSON.stringify(list));
    }
    return list;
  },

  saveOrders(orders) {
    localStorage.setItem('foodora_orders', JSON.stringify(orders));
  }
};

function handleLocalSystemData(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};

  // Clean endpoint path and extract query parameters
  const [path, queryString] = endpoint.split('?');
  const params = new URLSearchParams(queryString || '');

  // 1. Dashboard Metrics
  if (path === '/dashboard/metrics') {
    const orders = LocalSystemData.getOrders();
    const foods = LocalSystemData.getFoods();
    const users = LocalSystemData.getUsers();

    const totalOrders = orders.length;
    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const totalRevenue = orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + (o.total_amount || 0), 0);
    const activeUsers = users.filter(u => u.status === 'active').length;
    const outOfStockFoods = foods.filter(f => f.is_available === 0).length;

    const statusBreakdown = { pending: 0, preparing: 0, out_for_delivery: 0, delivered: 0, cancelled: 0 };
    orders.forEach(o => {
      if (statusBreakdown[o.status] !== undefined) statusBreakdown[o.status]++;
    });

    const recentOrders = [...orders].reverse().slice(0, 6);

    return {
      success: true,
      data: {
        totalOrders,
        pendingOrders,
        totalRevenue,
        activeUsers,
        outOfStockFoods,
        statusBreakdown,
        recentOrders
      }
    };
  }

  // 2. Categories
  if (path === '/categories') {
    const cats = LocalSystemData.getCategories();
    const foods = LocalSystemData.getFoods();

    if (method === 'GET') {
      const categoriesWithCount = cats.map(c => ({
        ...c,
        item_count: foods.filter(f => f.category_id === c.id || f.category_name === c.name).length
      }));
      return { success: true, categories: categoriesWithCount };
    }

    if (method === 'POST') {
      const newCat = {
        id: Date.now(),
        name: body.name,
        description: body.description || '',
        display_order: parseInt(body.display_order) || 0
      };
      cats.push(newCat);
      LocalSystemData.saveCategories(cats);
      return { success: true, message: 'Category created successfully.', category: newCat };
    }
  }

  if (path.startsWith('/categories/')) {
    const catId = parseInt(path.split('/')[2]);
    let cats = LocalSystemData.getCategories();

    if (method === 'PUT') {
      const idx = cats.findIndex(c => c.id === catId);
      if (idx > -1) {
        cats[idx] = { ...cats[idx], ...body, id: catId };
        LocalSystemData.saveCategories(cats);
        return { success: true, message: 'Category updated successfully.', category: cats[idx] };
      }
    }

    if (method === 'DELETE') {
      const foods = LocalSystemData.getFoods();
      const hasItems = foods.some(f => f.category_id === catId);
      if (hasItems) {
        return { success: false, message: 'Cannot delete category that contains food items.' };
      }
      cats = cats.filter(c => c.id !== catId);
      LocalSystemData.saveCategories(cats);
      return { success: true, message: 'Category deleted successfully.' };
    }
  }

  // 3. Foods
  if (path === '/foods') {
    let foods = LocalSystemData.getFoods();

    if (method === 'GET') {
      const page = Math.max(1, parseInt(params.get('page')) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(params.get('limit')) || 10));
      const search = (params.get('search') || '').toLowerCase();
      const categoryId = params.get('category_id');
      const isAvailable = params.get('is_available');
      const sort = params.get('sort');

      let filtered = [...foods];
      if (search) {
        filtered = filtered.filter(f => f.name.toLowerCase().includes(search) || (f.description && f.description.toLowerCase().includes(search)));
      }
      if (categoryId && categoryId !== 'all') {
        filtered = filtered.filter(f => String(f.category_id) === String(categoryId));
      }
      if (isAvailable !== null && isAvailable !== undefined && isAvailable !== '' && isAvailable !== 'all') {
        filtered = filtered.filter(f => String(f.is_available) === String(isAvailable));
      }

      if (sort === 'name-asc') filtered.sort((a, b) => a.name.localeCompare(b.name));
      else if (sort === 'name-desc') filtered.sort((a, b) => b.name.localeCompare(a.name));
      else if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
      else if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price);

      const total = filtered.length;
      const totalPages = Math.ceil(total / limit) || 1;
      const offset = (page - 1) * limit;
      const paged = filtered.slice(offset, offset + limit);

      return {
        success: true,
        data: paged,
        pagination: { total, page, limit, totalPages }
      };
    }

    if (method === 'POST') {
      const cats = LocalSystemData.getCategories();
      const cat = cats.find(c => c.id === parseInt(body.category_id)) || { name: 'Specialty' };
      const newFood = {
        id: Date.now(),
        name: body.name,
        price: parseFloat(body.price),
        category_id: parseInt(body.category_id),
        category_name: cat.name,
        is_available: body.is_available === 1 || body.is_available === true ? 1 : 0,
        description: body.description || '',
        prep_time: body.prep_time || '20-25 mins',
        image_url: body.image_url || ''
      };
      foods.unshift(newFood);
      LocalSystemData.saveFoods(foods);
      return { success: true, message: `"${newFood.name}" created successfully.`, food: newFood };
    }
  }

  if (path.startsWith('/foods/')) {
    const parts = path.split('/');
    const foodId = parseInt(parts[2]);
    let foods = LocalSystemData.getFoods();

    if (parts[3] === 'toggle-stock' && method === 'PATCH') {
      const food = foods.find(f => f.id === foodId);
      if (food) {
        food.is_available = food.is_available === 1 ? 0 : 1;
        LocalSystemData.saveFoods(foods);
        return {
          success: true,
          message: `"${food.name}" is now ${food.is_available === 1 ? 'In Stock' : 'Out of Stock'}.`,
          is_available: food.is_available
        };
      }
    }

    if (method === 'GET') {
      const food = foods.find(f => f.id === foodId);
      if (food) return { success: true, food };
      return { success: false, message: 'Food not found.' };
    }

    if (method === 'PUT') {
      const idx = foods.findIndex(f => f.id === foodId);
      if (idx > -1) {
        const cats = LocalSystemData.getCategories();
        const cat = cats.find(c => c.id === parseInt(body.category_id)) || { name: foods[idx].category_name };
        foods[idx] = {
          ...foods[idx],
          ...body,
          category_name: cat.name,
          id: foodId
        };
        LocalSystemData.saveFoods(foods);
        return { success: true, message: `"${foods[idx].name}" updated successfully.`, food: foods[idx] };
      }
    }

    if (method === 'DELETE') {
      foods = foods.filter(f => f.id !== foodId);
      LocalSystemData.saveFoods(foods);
      return { success: true, message: 'Food item deleted successfully.' };
    }
  }

  // 4. Users
  if (path === '/users') {
    let users = LocalSystemData.getUsers();
    const orders = LocalSystemData.getOrders();

    const search = (params.get('search') || '').toLowerCase();
    const role = params.get('role');
    const status = params.get('status');
    const page = Math.max(1, parseInt(params.get('page')) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(params.get('limit')) || 10));

    let filtered = users.map(u => {
      const userOrders = orders.filter(o => o.customer_email === u.email || o.customer_name === u.full_name);
      return {
        ...u,
        total_orders: userOrders.length,
        lifetime_spend: userOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0)
      };
    });

    if (search) {
      filtered = filtered.filter(u => u.username.toLowerCase().includes(search) || u.full_name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search));
    }
    if (role && role !== 'all') filtered = filtered.filter(u => u.role === role);
    if (status && status !== 'all') filtered = filtered.filter(u => u.status === status);

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const offset = (page - 1) * limit;

    return {
      success: true,
      data: filtered.slice(offset, offset + limit),
      pagination: { total, page, limit, totalPages }
    };
  }

  if (path.startsWith('/users/')) {
    const parts = path.split('/');
    const userId = parseInt(parts[2]);
    let users = LocalSystemData.getUsers();

    if (parts[3] === 'toggle-status' && method === 'PATCH') {
      const u = users.find(x => x.id === userId);
      if (u) {
        u.status = u.status === 'active' ? 'deactivated' : 'active';
        LocalSystemData.saveUsers(users);
        return { success: true, message: `Account @${u.username} is now ${u.status}.` };
      }
    }

    if (method === 'GET') {
      const user = users.find(u => u.id === userId);
      if (user) {
        const orders = LocalSystemData.getOrders().filter(o => o.customer_email === user.email || o.customer_name === user.full_name);
        return { success: true, user, orderHistory: orders };
      }
    }

    if (method === 'PUT') {
      const idx = users.findIndex(u => u.id === userId);
      if (idx > -1) {
        users[idx] = { ...users[idx], ...body, id: userId };
        LocalSystemData.saveUsers(users);
        return { success: true, message: `Account @${users[idx].username} updated successfully.`, user: users[idx] };
      }
    }

    if (method === 'DELETE') {
      users = users.filter(u => u.id !== userId);
      LocalSystemData.saveUsers(users);
      return { success: true, message: 'User account deleted.' };
    }
  }

  // 5. Orders
  if (path === '/orders') {
    let orders = LocalSystemData.getOrders();
    const status = params.get('status');
    const search = (params.get('search') || '').toLowerCase();
    const page = Math.max(1, parseInt(params.get('page')) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(params.get('limit')) || 10));

    let filtered = [...orders];
    if (status && status !== 'all') filtered = filtered.filter(o => o.status === status);
    if (search) {
      filtered = filtered.filter(o => o.order_number.toLowerCase().includes(search) || o.customer_name.toLowerCase().includes(search) || (o.customer_phone && o.customer_phone.includes(search)));
    }

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const offset = (page - 1) * limit;

    return {
      success: true,
      data: filtered.slice(offset, offset + limit),
      pagination: { total, page, limit, totalPages }
    };
  }

  if (path.startsWith('/orders/')) {
    const parts = path.split('/');
    const orderId = parseInt(parts[2]);
    let orders = LocalSystemData.getOrders();

    if (parts[3] === 'status' && method === 'PATCH') {
      const ord = orders.find(o => o.id === orderId);
      if (ord) {
        ord.status = body.status;
        LocalSystemData.saveOrders(orders);
        return { success: true, message: `Order ${ord.order_number} status updated to ${ord.status}.` };
      }
    }

    if (parts[3] === 'cancel' && method === 'PATCH') {
      const ord = orders.find(o => o.id === orderId);
      if (ord) {
        ord.status = 'cancelled';
        LocalSystemData.saveOrders(orders);
        return { success: true, message: `Order ${ord.order_number} has been cancelled.` };
      }
    }

    if (method === 'GET') {
      const order = orders.find(o => o.id === orderId);
      if (order) return { success: true, order };
    }
  }

  return { success: true, data: [] };
}

/**
 * Toast Notification System
 */
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:16px;">✕</button>
  `;

  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/**
 * Confirmation Modal for Destructive Actions
 */
function showConfirmModal({ title, message, confirmText = 'Confirm', confirmStyle = 'btn-danger', onConfirm }) {
  let modal = document.getElementById('confirm-modal-overlay');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'confirm-modal-overlay';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-card" style="max-width: 440px;">
        <div class="modal-header">
          <h3 class="modal-title" id="confirm-modal-title">Confirm Action</h3>
          <button class="modal-close-btn" onclick="closeConfirmModal()">✕</button>
        </div>
        <div class="modal-body" id="confirm-modal-body">
          <p>Are you sure you want to proceed?</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeConfirmModal()">Cancel</button>
          <button class="btn ${confirmStyle}" id="confirm-modal-action-btn">${confirmText}</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  document.getElementById('confirm-modal-title').textContent = title || 'Confirm Action';
  document.getElementById('confirm-modal-body').innerHTML = `<p style="font-size:14px;color:#334155;">${message}</p>`;

  const actionBtn = document.getElementById('confirm-modal-action-btn');
  actionBtn.textContent = confirmText;
  actionBtn.className = `btn ${confirmStyle}`;
  actionBtn.onclick = () => {
    closeConfirmModal();
    if (typeof onConfirm === 'function') onConfirm();
  };

  modal.classList.add('open');
}

function closeConfirmModal() {
  const modal = document.getElementById('confirm-modal-overlay');
  if (modal) modal.classList.remove('open');
}

/**
 * Format Currency in Sri Lankan Rupees (LKR)
 */
function formatLKR(amount) {
  const num = Number(amount) || 0;
  return `LKR ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format Date & Time
 */
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateStr;
  }
}

/**
 * Render Reusable Pagination Controls
 */
function renderPagination(pagination, onPageChange) {
  const { total, page, limit, totalPages } = pagination;
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  let html = `
    <div>Showing <strong>${startItem}-${endItem}</strong> of <strong>${total}</strong> records</div>
    <div class="pagination-controls">
      <button class="page-btn" ${page <= 1 ? 'disabled' : ''} onclick="${onPageChange}(${page - 1})">
        ← Previous
      </button>
  `;

  // Display window of up to 5 page numbers
  let startP = Math.max(1, page - 2);
  let endP = Math.min(totalPages, startP + 4);
  if (endP - startP < 4) startP = Math.max(1, endP - 4);

  for (let p = startP; p <= endP; p++) {
    html += `
      <button class="page-btn ${p === page ? 'active' : ''}" onclick="${onPageChange}(${p})">
        ${p}
      </button>
    `;
  }

  html += `
      <button class="page-btn" ${page >= totalPages ? 'disabled' : ''} onclick="${onPageChange}(${page + 1})">
        Next →
      </button>
    </div>
  `;

  return html;
}

/**
 * Setup Global Layout Shell Elements (User meta, mobile toggle)
 */
document.addEventListener('DOMContentLoaded', () => {
  // If not on login page, populate admin user card
  if (!window.location.pathname.endsWith('login.html')) {
    const user = getStoredUser();
    if (user) {
      const nameEl = document.querySelector('.admin-meta-name');
      const avatarEl = document.querySelector('.admin-avatar');
      if (nameEl) nameEl.textContent = user.full_name || user.username;
      if (avatarEl) avatarEl.textContent = (user.username || 'A').charAt(0).toUpperCase();
    }

    // Mobile sidebar toggle
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.querySelector('.sidebar');
    if (mobileBtn && sidebar) {
      mobileBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });
    }

    initAdminScrollAnimations();
  }
});

/**
 * Responsive Scroll Animations for Admin Dashboard
 */
function initAdminScrollAnimations() {
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('.metric-card, .card, .alert-box');
  const isMobile = (window.innerWidth || 1024) < 768;

  targets.forEach((el, idx) => {
    el.classList.add('admin-scroll-reveal');
    const delay = isMobile ? Math.min((idx % 3) * 60, 180) : Math.min((idx % 4) * 80, 320);
    el.style.setProperty('--admin-reveal-delay', `${delay}ms`);
  });

  if (reducedMotion || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: isMobile ? 0.04 : 0.08,
      rootMargin: isMobile ? '0px 0px -12px 0px' : '0px 0px -30px 0px'
    });

    const vh = window.innerHeight || 800;
    targets.forEach((el) => {
      if (el.getBoundingClientRect().top < vh * 0.96) {
        requestAnimationFrame(() => el.classList.add('is-visible'));
      } else {
        observer.observe(el);
      }
    });
  }

  // Topbar shadow & scroll-to-top button
  let topBtn = document.getElementById('admin-scroll-top-btn');
  if (!topBtn) {
    topBtn = document.createElement('button');
    topBtn.id = 'admin-scroll-top-btn';
    topBtn.className = 'admin-scroll-top-btn';
    topBtn.type = 'button';
    topBtn.setAttribute('aria-label', 'Scroll to top');
    topBtn.innerHTML = '↑';
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(topBtn);
  }

  const topbar = document.querySelector('.topbar');
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const sy = window.scrollY || 0;
        if (topbar) topbar.classList.toggle('scrolled', sy > 12);
        if (topBtn) topBtn.classList.toggle('visible', sy > 240);
      });
    }
  }, { passive: true });
}

