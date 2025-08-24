const { Router } = require('express');
const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../db');

const r = Router();

/* -------------- helper: optional auth (token ho to user set; na ho to null) -------------- */
function getUserFromAuthHeader(req) {
  try {
    const hdr = req.headers.authorization;
    if (!hdr) return null;
    const token = hdr.split(' ')[1];
    return jwt.verify(token, process.env.JWT_SECRET); // { id, role, email }
  } catch {
    return null;
  }
}

/* -------------- GET /stores (public) --------------
Query params:
  search: string (optional)
  sort:   name:asc|name:desc|avg:asc|avg:desc|ratings:asc|ratings:desc|createdAt:asc|createdAt:desc (default: createdAt:desc)
  page:   1-based (default: 1)
  pageSize: (default: 10)

If Authorization Bearer token diya ho, response me current user ka rating 'myRating' field me aayega.
---------------------------------------------------- */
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

    const me = getUserFromAuthHeader(req); // may be null
    const myUserId = me?.id || null;

    const pool = await getPool();

    let where = '';
    if (search) where = `WHERE s.Name LIKE @Search OR s.Address LIKE @Search`;

    // total count
    const countQ = await pool.request()
      .input('Search', sql.NVarChar(260), `%${search}%`)
      .query(`
        SELECT COUNT(*) AS total
        FROM dbo.Stores s
        ${where}
      `);

    const total = countQ.recordset[0].total;
    const offset = (page - 1) * pageSize;

    // list with summary + my rating (if logged in)
    const listReq = pool.request()
      .input('Search', sql.NVarChar(260), `%${search}%`)
      .input('PageSize', sql.Int, pageSize)
      .input('Offset', sql.Int, offset)
      .input('MyUserId', sql.UniqueIdentifier, myUserId);

    const listQ = await listReq.query(`
      SELECT 
        s.Id, s.Name, s.Address, s.CreatedAt,
        vw.AvgRating, vw.RatingsCount,
        -- current user's rating (null if not logged or not rated)
        (SELECT TOP 1 Score FROM dbo.Ratings r2 WHERE r2.StoreId = s.Id AND r2.UserId = @MyUserId) AS MyRating
      FROM dbo.Stores s
      LEFT JOIN dbo.vwStoreSummary vw ON vw.StoreId = s.Id
      ${where}
      ORDER BY ${orderBy} ${dir === 'asc' ? 'ASC' : 'DESC'}
      OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
    `);

    return res.json({
      total,
      page,
      pageSize,
      items: listQ.recordset
    });
  } catch (e) {
    console.error('USER /stores error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
});

/* -------------- POST /ratings (auth required) --------------
Body:
  { "storeId": "<guid>", "score": 1..5 }

Creates or updates the user's rating for a store.
---------------------------------------------------- */
r.post('/ratings', async (req, res) => {
  try {
    const me = getUserFromAuthHeader(req);
    if (!me) return res.status(401).json({ message: 'Unauthorized' });

    const { storeId, score } = req.body;
    const intScore = parseInt(score, 10);
    if (!storeId) return res.status(400).json({ message: 'storeId required' });
    if (!(intScore >= 1 && intScore <= 5)) return res.status(400).json({ message: 'score must be 1..5' });

    const pool = await getPool();

    // store exists?
    const s = await pool.request()
      .input('StoreId', sql.UniqueIdentifier, storeId)
      .query(`SELECT 1 FROM dbo.Stores WHERE Id=@StoreId`);
    if (!s.recordset.length) return res.status(404).json({ message: 'Store not found' });

    // UPSERT rating
    await pool.request()
      .input('StoreId', sql.UniqueIdentifier, storeId)
      .input('UserId', sql.UniqueIdentifier, me.id)
      .input('Score', sql.Int, intScore)
      .query(`
        IF EXISTS (SELECT 1 FROM dbo.Ratings WHERE StoreId=@StoreId AND UserId=@UserId)
        BEGIN
          UPDATE dbo.Ratings
          SET Score=@Score, UpdatedAt=SYSUTCDATETIME()
          WHERE StoreId=@StoreId AND UserId=@UserId;
        END
        ELSE
        BEGIN
          INSERT INTO dbo.Ratings (StoreId, UserId, Score)
          VALUES (@StoreId, @UserId, @Score);
        END
      `);

    return res.status(200).json({ message: 'Rating saved' });
  } catch (e) {
    console.error('USER /ratings error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
});

module.exports = r;
