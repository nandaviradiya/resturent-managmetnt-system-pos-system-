const dbManager = require('./database');

// Initialize database
async function init() {
    console.log('Initializing database...');
    await dbManager.initialize();
    console.log('Database initialization complete!');
    console.log('Database location:', require('path').join(__dirname, 'pos.db'));

    // Close connection
    dbManager.close();
}

init().catch(console.error);
