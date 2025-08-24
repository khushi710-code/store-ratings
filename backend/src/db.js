const path = require('path');

// Load .env from backend folder for sure
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const sql = require('mssql');

// 1) Read both styles: split fields + full connection string
const {
  DB_SERVER,
  DB_INSTANCE,
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  DATABASE_URL, // if you still have the old single-string style
} = process.env;

// 2) Build a safe config in multiple fallbacks
let config;

// Prefer explicit fields (server + instance)
if (DB_SERVER && DB_NAME && (DB_USER || DB_PASSWORD)) {
  // For named instance, many setups like: server: 'MACHINE\\SQLEXPRESS'
  const serverFull = DB_INSTANCE ? `${DB_SERVER}\\${DB_INSTANCE}` : DB_SERVER;

  config = {
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    server: serverFull, // must be a string
    options: {
      trustServerCertificate: true,
      encrypt: false,
      // If you used 'instanceName' earlier and it fails, comment it out.
      // instanceName: DB_INSTANCE,
    },
  };
} else if (DATABASE_URL) {
  // Fallback: use a single connection string if provided
  config = {
    connectionString: DATABASE_URL,
    options: { trustServerCertificate: true, encrypt: false },
  };
} else {
  throw new Error(
    'DB config missing. Set either DB_SERVER/DB_INSTANCE/DB_NAME/DB_USER/DB_PASSWORD or DATABASE_URL in .env'
  );
}

// TEMP: log once so we can see what went in (no passwords)
console.log('DB CONFIG ->', {
  server: config.server || '(from connectionString)',
  database: config.database,
});

let pool;
async function getPool() {
  if (pool) return pool;
  // If connectionString provided, sql.connect can take the config object too
  pool = await sql.connect(config);
  return pool;
}

module.exports = { sql, getPool };
