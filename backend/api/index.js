/**
 * Vercel Serverless Entry Point
 * Wraps the Express app so Vercel can invoke it as a serverless function.
 *
 * NOTE: SQLite writes to the filesystem, which is read-only on Vercel.
 * The database works for reads during a function's lifetime but data is
 * NOT persisted between invocations. For a production deployment replace
 * SQLite with a hosted database (e.g. PlanetScale, Neon, Supabase, MongoDB Atlas).
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initSchema } = require('../config/db');
const { seedDatabase } = require('../data/seed');

const authRoutes      = require('../routes/auth');
const dashboardRoutes = require('../routes/dashboard');
const categoriesRoutes = require('../routes/categories');
const foodsRoutes     = require('../routes/foods');
const usersRoutes     = require('../routes/users');
const ordersRoutes    = require('../routes/orders');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Mount all API routes — Vercel strips the leading /api prefix before
// passing the request here, so mount at / and restore /api paths below.
app.use('/api/auth',       authRoutes);
app.use('/api/dashboard',  dashboardRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/foods',      foodsRoutes);
app.use('/api/users',      usersRoutes);
app.use('/api/orders',     ordersRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'online', timestamp: new Date().toISOString() });
});

app.use('/api/*', (_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found.' });
});

// Initialise DB schema + seed once per cold start, then export the handler.
let ready = false;
module.exports = async (req, res) => {
  if (!ready) {
    await initSchema();
    await seedDatabase();
    ready = true;
  }
  app(req, res);
};
