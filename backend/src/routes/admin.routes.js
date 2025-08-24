const { Router } = require('express');
const { getPool, sql } = require('../db');
const { auth, requireRole } = require('../middlewares/auth');
const { isValidName, isValidAddress, isValidPassword, isValidEmail } = require('../utils/validators');

const r = Router();

/* All admin routes need ADMIN role */
r.use(auth, requireRole('ADMIN'));

/* ---------- 1) Create user (ADMIN can create ADMIN / STORE_OWNER / NORMAL_USER) ---------- */
r.post('/users', async (req, res) => {
  try {
    const { name, email, address, password, role } = req.body;

    if (!isValidName(name)) return res.status(400).json({ message: 'Name 20-60 chars' });
    if (!isValidEmail(email)) return res.status(400).json({ message: 'Invalid email' });
    if (!isValidAddress(address)) return res.status(400).json({ message: 'Address <= 400 chars' });
    if (!isValidPassword(password)) return res.status(400).json({ message: 'Password 8-16, 1 uppercase & 1 special' });
    if (!['ADMIN','NORMAL_USER','STORE_OWNER'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash(password, 10);

    const pool = await getPool();

    // unique email check
    const exists = await pool.request()
      .input('Email', sql.NVarChar(255), email)
      .query('SELECT 1 FROM dbo.Users WHERE Email=@Email');

    if (exists.recordset.length) return res.status(409).json({ message: 'Email already registered' });

    await pool.request()
      .input('Name', sql.NVarChar(60), name.trim())
      .input('Email', sql.NVarChar(255), email)
      .input('Address', sql.NVarChar(400), address || null)
      .input('PasswordHash', sql.NVarChar(255), hash)
      .input('Role', sql.NVarChar(20), role)
      .query(`
        INSERT INTO dbo.Users (Name, Email, Address, PasswordHash, Role)
        VALUES (@Name, @Email, @Address, @PasswordHash, @Role);
      `);

    return res.status(201).json({ message: 'User created' });
  } catch (e) {
    console.error('ADMIN /users error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
});

/* ---------- 2) Create store (ownerEmail optional; must be STORE_OWNER if provided) ---------- */
r.post('/stores', async (req, res) => {
  try {
    const { name, address, ownerEmail } = req.body;

    if (!name || name.trim().length < 1 || name.trim().length > 60) {
      return res.status(400).json({ message: 'Store name 1-60 chars' });
    }
    if (!isValidAddress(address) || !address) return res.status(400).json({ message: 'Address required (<= 400 chars)' });

    const pool = await getPool();

    let ownerId = null;
    if (ownerEmail) {
      const q = await pool.request()
        .input('Email', sql.NVarChar(255), ownerEmail)
        .query(`SELECT TOP 1 Id, Role FROM dbo.Users WHERE Email=@Email`);
      if (!q.recordset.length) {
        return res.status(400).json({ message: 'Owner email not found' });
      }
      const u = q.recordset[0];
      if (u.Role !== 'STORE_OWNER') return res.status(400).json({ message: 'Owner must have role STORE_OWNER' });
      ownerId = u.Id;
    }

    await pool.request()
      .input('Name', sql.NVarChar(60), name.trim())
      .input('Address', sql.NVarChar(400), address.trim())
      .input('OwnerId', sql.UniqueIdentifier, ownerId)
      .query(`
        INSERT INTO dbo.Stores (Name, Address, OwnerId)
        VALUES (@Name, @Address, @OwnerId);
      `);

    return res.status(201).json({ message: 'Store created' });
  } catch (e) {
    console.error('ADMIN /stores error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
});

/* ---------- 3) Dashboard counts ---------- */
r.get('/dashboard', async (_req, res) => {
  try {
    const pool = await getPool();

    const [usersTotal, usersByRole, storesTotal, ratingsTotal] = await Promise.all([
      pool.request().query(`SELECT COUNT(*) AS cnt FROM dbo.Users`),
      pool.request().query(`
        SELECT Role, COUNT(*) AS cnt 
        FROM dbo.Users 
        GROUP BY Role
      `),
      pool.request().query(`SELECT COUNT(*) AS cnt FROM dbo.Stores`),
      pool.request().query(`SELECT COUNT(*) AS cnt FROM dbo.Ratings`)
    ]);

    res.json({
      users: usersTotal.recordset[0].cnt,
      usersByRole: usersByRole.recordset,  // [{Role:'ADMIN',cnt:..}, ...]
      stores: storesTotal.recordset[0].cnt,
      ratings: ratingsTotal.recordset[0].cnt
    });
  } catch (e) {
    console.error('ADMIN /dashboard error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
});

/* ---------- 4) List users (search/sort/paginate) ---------- */
// /admin/users?search=...&sort=name:asc|createdAt:desc&page=1&pageSize=10
r.get('/users', async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const sort = (req.query.sort || 'createdAt:desc').toLowerCase();
    const page = parseInt(req.query.page || '1', 10);
    const pageSize = parseInt(req.query.pageSize || '10', 10);

    const allowedSort = new Set(['name:asc','name:desc','createdat:asc','createdat:desc','role:asc','role:desc']);
    const pick = allowedSort.has(sort) ? sort : 'createdat:desc';
    const [col, dir] = pick.split(':');
    const orderBy = col === 'createdat' ? 'CreatedAt' :
                    col === 'name' ? 'Name' :
                    col === 'role' ? 'Role' : 'CreatedAt';

    const pool = await getPool();

    let where = '';
    if (search) {
      where = `WHERE Name LIKE @Search OR Email LIKE @Search`;
    }

    const countQ = await pool.request()
      .input('Search', sql.NVarChar(260), `%${search}%`)
      .query(`
        SELECT COUNT(*) AS total
        FROM dbo.Users
        ${where}
      `);

    const total = countQ.recordset[0].total;
    const offset = (page - 1) * pageSize;

    const listQ = await pool.request()
      .input('Search', sql.NVarChar(260), `%${search}%`)
      .input('PageSize', sql.Int, pageSize)
      .input('Offset', sql.Int, offset)
      .query(`
        SELECT Id, Name, Email, Address, Role, CreatedAt
        FROM dbo.Users
        ${where}
        ORDER BY ${orderBy} ${dir === 'asc' ? 'ASC' : 'DESC'}
        OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
      `);

    res.json({
      total,
      page,
      pageSize,
      items: listQ.recordset
    });
  } catch (e) {
    console.error('ADMIN list users error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
});

/* ---------- 5) List stores (search/sort/paginate with rating summary) ---------- */
// /admin/stores?search=...&sort=avg:desc|name:asc|ratings:desc&page=1&pageSize=10
r.get('/stores', async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const sort = (req.query.sort || 'createdAt:desc').toLowerCase();
    const page = parseInt(req.query.page || '1', 10);
    const pageSize = parseInt(req.query.pageSize || '10', 10);

    const allowedSort = new Set(['name:asc','name:desc','avg:asc','avg:desc','ratings:asc','ratings:desc','createdat:desc','createdat:asc']);
    const pick = allowedSort.has(sort) ? sort : 'createdat:desc';
    const [col, dir] = pick.split(':');

    const orderBy = col === 'name' ? 's.Name'
                   : col === 'avg' ? 'vw.AvgRating'
                   : col === 'ratings' ? 'vw.RatingsCount'
                   : 's.CreatedAt';

    const pool = await getPool();

    let where = '';
    if (search) {
      where = `WHERE s.Name LIKE @Search OR s.Address LIKE @Search`;
    }

    const countQ = await pool.request()
      .input('Search', sql.NVarChar(260), `%${search}%`)
      .query(`
        SELECT COUNT(*) AS total
        FROM dbo.Stores s
        ${where}
      `);

    const total = countQ.recordset[0].total;
    const offset = (page - 1) * pageSize;

    const listQ = await pool.request()
      .input('Search', sql.NVarChar(260), `%${search}%`)
      .input('PageSize', sql.Int, pageSize)
      .input('Offset', sql.Int, offset)
      .query(`
        SELECT 
          s.Id, s.Name, s.Address, s.OwnerId, s.CreatedAt,
          vw.AvgRating, vw.RatingsCount,
          u.Email AS OwnerEmail
        FROM dbo.Stores s
        LEFT JOIN dbo.vwStoreSummary vw ON vw.StoreId = s.Id
        LEFT JOIN dbo.Users u ON u.Id = s.OwnerId
        ${where}
        ORDER BY ${orderBy} ${dir === 'asc' ? 'ASC' : 'DESC'}
        OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
      `);

    res.json({
      total,
      page,
      pageSize,
      items: listQ.recordset
    });
  } catch (e) {
    console.error('ADMIN list stores error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
});

module.exports = r;
