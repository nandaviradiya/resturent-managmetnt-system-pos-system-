/**
 * Simple migration script using existing dbManager
 * Usage: node local-backend/db/migrations/run-simple-migration.js
 */

const path = require('path');
const fs = require('fs');

// Import the database manager
const dbManager = require('../database');

async function runMigration() {
    console.log('🚀 Starting Enhanced Profit Tracking Migration...\n');
    
    try {
        // Initialize database
        await dbManager.initialize();
        
        console.log('✅ Database initialized\n');
        console.log('📝 Executing migration SQL...\n');
        
        // Read migration SQL file
        const migrationSQL = fs.readFileSync(
            path.join(__dirname, 'enhanced-profit-tracking.sql'),
            'utf8'
        );
        
        // Execute the migration
        dbManager.exec(migrationSQL);
        
        console.log('✅ Migration SQL executed successfully\n');
        
        // Verify tables were created
        verifyTables();
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

function verifyTables() {
    console.log('🔍 Verifying tables...\n');
    
    try {
        // Check daily_profits table
        const dailyCount = dbManager.get("SELECT COUNT(*) as count FROM daily_profits");
        console.log(`✅ daily_profits table verified (${dailyCount?.count || 0} records)`);
        
        // Check monthly_profits table
        const monthlyCount = dbManager.get("SELECT COUNT(*) as count FROM monthly_profits");
        console.log(`✅ monthly_profits table verified (${monthlyCount?.count || 0} records)`);
        
        // Check yearly_profits table
        const yearlyCount = dbManager.get("SELECT COUNT(*) as count FROM yearly_profits");
        console.log(`✅ yearly_profits table verified (${yearlyCount?.count || 0} records)`);
        
        console.log('\n✨ Migration completed successfully!\n');
        console.log('📊 Next steps:');
        console.log('   1. Restart the backend server');
        console.log('   2. Generate a sales report to populate profit data');
        console.log('   3. View profits in cashier, manager, or admin dashboards\n');
        
        // Close database connection
        dbManager.close();
        
    } catch (error) {
        console.error('❌ Error verifying tables:', error.message);
        process.exit(1);
    }
}

// Run the migration
runMigration();
