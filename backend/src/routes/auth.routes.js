const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../db');
const { isValidName, isValidAddress, isValidPassword, isValidEmail } = require('../utils/validators');

const r = Router();

/** POST /auth/register -> NORMAL_USER signup */
r.post('/register', async (req, res) => {
  try {
    const { name, email, address, password } = req.body;

    if (!isValidName(name)) return res.status(400).json({ message: 'Name 20-60 chars' });
    if (!isValidEmail(email)) return res.status(400).json({ message: 'Invalid email' });
    if (!isValidAddress(address)) return res.status(400).json({ message: 'Address <= 400 chars' });
    if (!isValidPassword(password)) return res.status(400).json({ message: 'Password 8-16, 1 uppercase & 1 special' });

    const pool = await getPool();

    const exists = await pool.request()
      .input('Email', sql.NVarChar(255), email)
      .query('SELECT 1 FROM dbo.Users WHERE Email=@Email');

    if (exists.recordset.length) return res.status(409).json({ message: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);

    await pool.request()
      .input('Name', sql.NVarChar(60), name.trim())
      .input('Email', sql.NVarChar(255), email)
      .input('Address', sql.NVarChar(400), address || null)
      .input('PasswordHash', sql.NVarChar(255), hash)
      .input('Role', sql.NVarChar(20), 'NORMAL_USER')
      .query(`
        INSERT INTO dbo.Users (Name, Email, Address, PasswordHash, Role)
        VALUES (@Name, @Email, @Address, @PasswordHash, @Role);
      `);

    return res.status(201).json({ message: 'Registered' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Server error' });
  }
});

/** POST /auth/login -> returns JWT */
r.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const pool = await getPool();

    const q = await pool.request()
      .input('Email', sql.NVarChar(255), email)
      .query(`SELECT TOP 1 Id, Name, Email, PasswordHash, Role FROM dbo.Users WHERE Email=@Email`);

    if (!q.recordset.length) return res.status(401).json({ message: 'Invalid credentials' });

    const user = q.recordset[0];
    const ok = await bcrypt.compare(password, user.PasswordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.Id, role: user.Role, email: user.Email },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return res.json({ token, user: { id: user.Id, name: user.Name, email: user.Email, role: user.Role } });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = r;
