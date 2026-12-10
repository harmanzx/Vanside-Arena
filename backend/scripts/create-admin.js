// Usage: npm run create-admin -- admin@vanside.local MyStrongPassword
// Creates (or promotes) an admin account. Uses the DB credentials from .env
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

(async () => {
  const [email, password] = process.argv.slice(2);
  if (!email || !password || password.length < 8) {
    console.error('Usage: npm run create-admin -- <email> <password (8+ chars)>');
    process.exit(1);
  }
  // admin creation needs INSERT/UPDATE on users -> vanside_app has it
  const db = await mysql.createConnection({
    host: process.env.DB_HOST, port: process.env.DB_PORT,
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME
  });
  const hash = await bcrypt.hash(password, 10);
  await db.query(
    `INSERT INTO users (username, email, password_hash, role)
     VALUES ('Admin', ?, ?, 'admin')
     ON DUPLICATE KEY UPDATE role = 'admin', password_hash = VALUES(password_hash)`,
    [email.toLowerCase(), hash]);
  console.log(`Admin ready: ${email}`);
  await db.end();
})().catch(e => { console.error(e.message); process.exit(1); });
