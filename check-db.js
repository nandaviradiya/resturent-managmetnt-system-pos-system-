const dbManager = require('./local-backend/db/database');

async function main() {
  console.log('Checking database...');
  await dbManager.initialize();

  const users = dbManager.all('SELECT id, username, role, full_name, created_at FROM users');
  console.log('Users in database:', users);

  const cookUser = dbManager.get('SELECT id, username, role, full_name FROM users WHERE username = ?', ['cook']);
  console.log('Cook user:', cookUser);

  const usersTable = dbManager.get(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'"
  );
  console.log('Users table SQL:', usersTable?.sql);

  dbManager.close();
}

main().catch((err) => {
  console.error('check-db failed:', err);
  try {
    dbManager.close();
  } catch (e) {}
  process.exit(1);
});