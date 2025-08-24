require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const { getPool } = require('./db');
const authRoutes  = require('./routes/auth.routes.js');
const adminRoutes = require('./routes/admin.routes.js');
const userRoutes = require('./routes/user.routes.js');
const ownerRoutes = require('./routes/owner.routes.js');



const app = express(); // 👈 app create first

// Middlewares
app.use(express.json());
app.use('/', userRoutes); // exposes GET /stores and POST /ratings
app.use('/owner', ownerRoutes);


app.use(cookieParser());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(helmet());

// Basic & health
app.get('/', (_req, res) => res.send('Store Ratings API'));
app.get('/health', (_req, res) => res.json({ ok: true }));

// Debug: env
app.get('/debug/env', (_req, res) => {
  res.json({
    DB_SERVER: process.env.DB_SERVER,
    DB_INSTANCE: process.env.DB_INSTANCE,
    DB_NAME: process.env.DB_NAME,
    DB_USER: process.env.DB_USER
  });
});

// Debug: DB connectivity
app.get('/debug/db', async (_req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query('SELECT TOP 1 name FROM sys.databases');
    res.json({ ok: true, firstDb: r.recordset[0]?.name });
  } catch (e) {
    console.error('DB test error:', e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Debug: schema check
app.get('/debug/schema', async (_req, res) => {
  try {
    const pool = await getPool();
    const q = await pool.request().query(
      "SELECT name FROM sys.tables WHERE name IN ('Users','Stores','Ratings') ORDER BY name"
    );
    res.json({ ok: true, tables: q.recordset.map(r => r.name) });
  } catch (e) {
    console.error('Schema test error:', e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Routes
app.use('/auth', authRoutes);
app.use('/admin', adminRoutes); // 👈 mount AFTER app is created

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
