const { Router } = require('express');
const { getPool, sql } = require('../db');
const { auth, requireRole } = require('../middlewares/auth');

const r = Router();

// all owner routes need auth + STORE_OWNER role
r.use(auth, requireRole('STORE_OWNER'));

/* 1) GET /owner/stores  — current owner’s stores with avg + count */
r.get('/stores', async (req, res) => {
  try {
    const ownerId = req.user.id;
    const pool = await getPool();

    const q = await pool.request()
      .input('OwnerId', sql.UniqueIdentifier, ownerId)
      .query(`
        SELECT 
          s.Id, s.Name, s.Address, s.CreatedAt,
          vw.AvgRating, vw.RatingsCount
        FROM dbo.Stores s
        LEFT JOIN dbo.vwStoreSummary vw ON vw.StoreId = s.Id
        WHERE s.OwnerId = @OwnerId
        ORDER BY s.CreatedAt DESC
      `);

    res.json({ items: q.recordset });
  } catch (e) {
    console.error('OWNER /stores error:', e);
    res.status(500).json({ message: 'Server error', error: e.message });
  }
});

/* 2) GET /owner/stores/:id/raters  — list of users who rated a given store */
r.get('/stores/:id/raters', async (req, res) => {
  try {
    const ownerId = req.user.id;
    const storeId = req.params.id;
    const pool = await getPool();

    // verify store belongs to this owner
    const s = await pool.request()
      .input('StoreId', sql.UniqueIdentifier, storeId)
      .input('OwnerId', sql.UniqueIdentifier, ownerId)
      .query(`SELECT 1 FROM dbo.Stores WHERE Id=@StoreId AND OwnerId=@OwnerId`);
    if (!s.recordset.length) return res.status(404).json({ message: 'Store not found for owner' });

    // list raters
    const q = await pool.request()
      .input('StoreId', sql.UniqueIdentifier, storeId)
      .query(`
        SELECT r.Id AS RatingId, r.Score, r.CreatedAt, r.UpdatedAt,
               u.Id AS UserId, u.Name, u.Email
        FROM dbo.Ratings r
        INNER JOIN dbo.Users u ON u.Id = r.UserId
        WHERE r.StoreId = @StoreId
        ORDER BY r.UpdatedAt DESC
      `);

    res.json({ items: q.recordset });
  } catch (e) {
    console.error('OWNER /stores/:id/raters error:', e);
    res.status(500).json({ message: 'Server error', error: e.message });
  }
});

module.exports = r;
