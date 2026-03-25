const dbManager = require('./local-backend/db/database');

async function checkUsers() {
    await dbManager.initialize();
    const users = dbManager.all('SELECT * FROM users');
    console.log(JSON.stringify(users, null, 2));
}

checkUsers();
