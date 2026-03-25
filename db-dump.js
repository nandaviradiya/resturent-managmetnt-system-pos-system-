async function main() {
  const db = require('./local-backend/db/database');
  await db.initialize();

  const tables = db.all(
    'SELECT id, table_number, status, current_order_id FROM tables ORDER BY table_number'
  );
  console.log('TABLES:', tables);

  const orders = db.all(
    "SELECT id, order_number, table_id, status, created_at FROM orders WHERE type='restaurant' ORDER BY created_at DESC LIMIT 50"
  );
  console.log('RESTAURANT ORDERS:', orders);

  const kitchen = db.all(
    "SELECT id, order_number, table_id, status, created_at FROM orders WHERE type='restaurant' AND status IN ('pending','preparing') ORDER BY created_at DESC LIMIT 50"
  );
  console.log('KITCHEN QUEUE:', kitchen);

  db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

