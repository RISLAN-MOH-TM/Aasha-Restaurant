/**
 * FOODORA Admin Dashboard - Backend Application Server
 * REST API built with Node.js, Express, and SQLite.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initSchema } = require('./config/db');
const { seedDatabase } = require('./data/seed');

// Import Route Handlers
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const categoriesRoutes = require('./routes/categories');
const foodsRoutes = require('./routes/foods');
const usersRoutes = require('./routes/users');
const ordersRoutes = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
// Allow larger payloads so admins can upload dish images (stored as compressed data URLs).
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Redirect legacy /admin/login to unified /login.html
app.get(['/admin/login', '/admin/login.html'], (req, res) => {
  res.redirect('/login.html');
});

// Serve Admin Frontend static files
const adminStaticPath = path.resolve(__dirname, '../admin');
app.use('/admin', express.static(adminStaticPath));

// Serve Root Website static files (HTML, CSS, JS)
const rootStaticPath = path.resolve(__dirname, '..');
app.use(express.static(rootStaticPath));

// Redirect root to the public home page.
app.get('/', (req, res) => {
  res.redirect('/index.html');
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/foods', foodsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/orders', ordersRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'FOODORA Admin Backend API'
  });
});

// 404 handler for unknown API endpoints
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} not found on this server.`
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Unhandled Server Error]:', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start Server after database schema and seed check
async function startServer() {
  try {
    await initSchema();
    await seedDatabase();

    app.listen(PORT, () => {
      console.log('====================================================');
      console.log(`🚀 FOODORA Admin Backend running on port ${PORT}`);
      console.log(`📊 Admin Dashboard: http://localhost:${PORT}/admin`);
      console.log(`🔌 API Endpoint:    http://localhost:${PORT}/api`);
      console.log('====================================================');
    });
  } catch (err) {
    console.error('Fatal startup error:', err);
    process.exit(1);
  }
}

startServer();
