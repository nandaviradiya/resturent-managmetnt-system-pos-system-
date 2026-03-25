const bcrypt = require('bcryptjs');
const dbManager = require('./database');

async function seedUsers() {
    try {
        await dbManager.initialize();

        console.log('Creating users with proper password hashes...');

        // Hash passwords
        const adminHash = bcrypt.hashSync('111', 10);
        const managerHash = bcrypt.hashSync('222', 10);
        const cashierHash = bcrypt.hashSync('333', 10);
        const waiterHash = bcrypt.hashSync('444', 10);
        const cookHash = bcrypt.hashSync('555', 10);

        // Delete existing users
        dbManager.run('DELETE FROM users', []);

        // Insert users with proper hashes
        dbManager.run(
            `INSERT INTO users (id, username, password_hash, role, full_name) 
      VALUES (?, ?, ?, ?, ?)`,
            ['admin-001', 'admin', adminHash, 'admin', 'System Administrator']
        );

        dbManager.run(
            `INSERT INTO users (id, username, password_hash, role, full_name) 
      VALUES (?, ?, ?, ?, ?)`,
            ['manager-001', 'manager', managerHash, 'manager', 'Store Manager']
        );

        dbManager.run(
            `INSERT INTO users (id, username, password_hash, role, full_name) 
      VALUES (?, ?, ?, ?, ?)`,
            ['cashier-001', 'cashier', cashierHash, 'cashier', 'Cashier User']
        );

        dbManager.run(
            `INSERT INTO users (id, username, password_hash, role, full_name) 
      VALUES (?, ?, ?, ?, ?)`,
            ['waiter-001', 'waiter', waiterHash, 'waiter', 'Waiter User']
        );

        dbManager.run(
            `INSERT INTO users (id, username, password_hash, role, full_name) 
      VALUES (?, ?, ?, ?, ?)`,
            ['cook-001', 'kitchen', cookHash, 'cook', 'Kitchen Staff']
        );

        console.log('✅ Users created successfully!');
        console.log('');
        console.log('Login credentials:');
        console.log('  Admin:   admin / 111');
        console.log('  Manager: manager / 222');
        console.log('  Cashier: cashier / 333');
        console.log('  Waiter:  waiter / 444');
        console.log('  Kitchen: kitchen / kitchen555');

        dbManager.close();
    } catch (error) {
        console.error('Error seeding users:', error);
        process.exit(1);
    }
}

seedUsers();
