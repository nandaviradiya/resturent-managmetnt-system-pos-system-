const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'pos.db');

async function main() {
  // Hard reset: delete the DB file so schema.sql is reapplied cleanly.
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
    console.log('✅ Deleted existing database:', DB_PATH);
  } else {
    console.log('ℹ️ No existing database to delete:', DB_PATH);
  }

  // Recreate DB with schema (no demo data)
  const dbManager = require('./database');
  await dbManager.initialize();
  dbManager.close();
  console.log('✅ Database recreated from schema.sql');

  // Seed only the default admin user (and nothing else)
  // Admin can then create real users/tables/products.
  const bcrypt = require('bcryptjs');
  const db = require('./database');
  await db.initialize();

  const adminExists = db.get('SELECT id FROM users WHERE username = ?', ['admin']);
  if (!adminExists?.id) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    db.run(
      `INSERT INTO users (id, username, password_hash, role, full_name)
       VALUES (?, ?, ?, ?, ?)`,
      ['admin-001', 'admin', adminHash, 'admin', 'System Administrator']
    );
    console.log('✅ Created admin user: admin / admin123');
  } else {
    console.log('ℹ️ Admin user already exists');
  }

  db.close();
}

main().catch((err) => {
  console.error('reset-db failed:', err);
  process.exit(1);
});

