require('dotenv').config();
const bcrypt = require('bcryptjs');
const { getPool, sql } = require('./db');

(async () => {
  try {
    const pool = await getPool();
    const email = 'admin@test.com';
    const name = 'Administrator Default Account'; // >= 20 chars
    const password = 'AdminPass!1';

    const ex = await pool.request()
      .input('Email', sql.NVarChar(255), email)
      .query('SELECT 1 FROM dbo.Users WHERE Email=@Email');

    if (ex.recordset.length) {
      console.log('Admin already exists');
      process.exit(0);
    }

    const hash = await bcrypt.hash(password, 10);
    await pool.request()
      .input('Name', sql.NVarChar(60), name)
      .input('Email', sql.NVarChar(255), email)
      .input('Address', sql.NVarChar(400), 'HQ')
      .input('PasswordHash', sql.NVarChar(255), hash)
      .input('Role', sql.NVarChar(20), 'ADMIN')
      .query(`
        INSERT INTO dbo.Users (Name, Email, Address, PasswordHash, Role)
        VALUES (@Name, @Email, @Address, @PasswordHash, @Role);
      `);

    console.log('Admin created: admin@test.com / AdminPass!1');
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
