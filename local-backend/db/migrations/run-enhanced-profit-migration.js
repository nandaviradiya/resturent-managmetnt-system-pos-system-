/**
 * Migration script to add enhanced profit tracking tables
 * This upgrades the daily profits table and adds monthly/yearly aggregation
 * 
 * Usage: node local-backend/db/migrations/run-enhanced-profit-migration.js
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Database path
const dbPath = path.join(__dirname, '..', 'pos.db');

console.log('🚀 Starting Enhanced Profit Tracking Migration...\n');
console.log(`📁 Database: ${dbPath}\n`);

// Read migration SQL file
const migrationSQL = fs.readFileSync(
    path.join(__dirname, 'enhanced-profit-tracking.sql'),
    'utf8'
);

// Connect to database
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Error connecting to database:', err.message);
        process.exit(1);
    }
    console.log('✅ Connected to database\n');
    
    // Run migration
    runMigration();
});

function runMigration() {
    console.log('📝 Executing migration SQL...\n');
    
    db.exec(migrationSQL, (err) => {
        if (err) {
            console.error('❌ Migration failed:', err.message);
            db.close();
            process.exit(1);
        }
        
        console.log('✅ Migration SQL executed successfully\n');
        
        // Verify tables were created
        verifyTables();
    });
}

function verifyTables() {
    console.log('🔍 Verifying tables...\n');
    
    // Check daily_profits table
    db.get("SELECT COUNT(*) as count FROM daily_profits", [], (err, row) => {
        if (err) {
            console.error('❌ Error checking daily_profits:', err.message);
        } else {
            console.log(`✅ daily_profits table verified (${row.count} records)`);
        }
        
        // Check monthly_profits table
        db.get("SELECT COUNT(*) as count FROM monthly_profits", [], (err, row) => {
            if (err) {
                console.error('❌ Error checking monthly_profits:', err.message);
            } else {
                console.log(`✅ monthly_profits table verified (${row.count} records)`);
            }
            
            // Check yearly_profits table
            db.get("SELECT COUNT(*) as count FROM yearly_profits", [], (err, row) => {
                if (err) {
                    console.error('❌ Error checking yearly_profits:', err.message);
                } else {
                    console.log(`✅ yearly_profits table verified (${row.count} records)`);
                }
                
                console.log('\n✨ Migration completed successfully!\n');
                console.log('📊 Next steps:');
                console.log('   1. Restart the backend server');
                console.log('   2. Generate a sales report to populate profit data');
                console.log('   3. View profits in cashier, manager, or admin dashboards\n');
                
                db.close();
            });
        });
    });
}

// Handle errors
process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled error:', error);
    if (db) db.close();
    process.exit(1);
});
