// Script to run the daily profits migration
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const dbPath = path.join(__dirname, 'pos.db');

console.log('🔄 Running Daily Profits Table Migration...\n');

const db = new sqlite3.Database(dbPath);

// Read the migration SQL file
const migrationSQL = fs.readFileSync(
    path.join(__dirname, 'migrations', 'add-daily-profits-table.sql'),
    'utf8'
);

db.exec(migrationSQL, (err) => {
    if (err) {
        console.error('❌ Migration failed:', err.message);
        db.close();
        process.exit(1);
    }

    console.log('✅ Migration completed successfully!');
    console.log('📊 Added daily_profits table for P&L tracking\n');

    // Verify the table was created
    db.get(
        "SELECT COUNT(*) as count FROM daily_profits",
        [],
        (err, row) => {
            if (err) {
                console.error('⚠️  Error verifying table:', err.message);
            } else {
                console.log(`✓ daily_profits table created with ${row.count} records`);
            }
            
            db.close();
        }
    );
});
