const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'pos.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

class DatabaseManager {
    constructor() {
        this.db = null;
        this.SQL = null;
    }

    async initialize() {
        try {
            // Initialize SQL.js
            this.SQL = await initSqlJs();

            // Load existing database or create new one
            let buffer;
            if (fs.existsSync(DB_PATH)) {
                buffer = fs.readFileSync(DB_PATH);
                this.db = new this.SQL.Database(buffer);
            } else {
                this.db = new this.SQL.Database();
            }

            // Read and execute schema
            const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
            this.db.exec(schema);

            // Lightweight migrations for existing databases
            this.ensureCookRoleAllowed();
            this.ensureCookUser();

            // Save database
            this.save();

            console.log('✅ Database initialized successfully');
            return this.db;
        } catch (error) {
            console.error('❌ Database initialization failed:', error);
            throw error;
        }
    }

    ensureCookRoleAllowed() {
        const usersTable = this.get(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'"
        );

        // If table doesn't exist yet (very first boot), schema.sql will create it.
        if (!usersTable?.sql) return;

        // Existing DBs created before the kitchen feature won't allow 'cook'
        if (usersTable.sql.includes("'cook'")) return;

        const transaction = this.transaction(() => {
            this.db.exec(`
                CREATE TABLE IF NOT EXISTS users_new (
                    id TEXT PRIMARY KEY,
                    username TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL CHECK(role IN ('admin', 'manager', 'cashier', 'waiter', 'cook')),
                    full_name TEXT NOT NULL,
                    created_at TEXT DEFAULT (datetime('now')),
                    updated_at TEXT DEFAULT (datetime('now')),
                    sync_status TEXT DEFAULT 'pending' CHECK(sync_status IN ('pending', 'synced', 'failed'))
                );
            `);

            // Copy existing users
            this.db.exec(`
                INSERT INTO users_new (id, username, password_hash, role, full_name, created_at, updated_at, sync_status)
                SELECT id, username, password_hash, role, full_name, created_at, updated_at, sync_status
                FROM users;
            `);

            this.db.exec('DROP TABLE users;');
            this.db.exec('ALTER TABLE users_new RENAME TO users;');
        });

        try {
            transaction();
            console.log("✅ Migrated users table to allow role 'cook'");
        } catch (err) {
            console.warn('⚠️ Cook role migration skipped/failed:', err.message);
        }
    }

    ensureCookUser() {
        try {
            const existingCook = this.get('SELECT id FROM users WHERE username = ?', ['cook']);
            if (existingCook?.id) return;

            // Insert cook user with a real bcrypt hash (default password: cook123)
            const cookHash = bcrypt.hashSync('cook123', 10);
            this.run(
                `INSERT OR IGNORE INTO users (id, username, password_hash, role, full_name)
                 VALUES (?, ?, ?, ?, ?)`,
                ['cook-001', 'cook', cookHash, 'cook', 'Kitchen Cook']
            );
            console.log("✅ Created default cook user (cook / cook123)");
        } catch (err) {
            console.warn('⚠️ Could not create default cook user:', err.message);
        }
    }

    save() {
        if (this.db) {
            const data = this.db.export();
            const buffer = Buffer.from(data);
            fs.writeFileSync(DB_PATH, buffer);
        }
    }

    getConnection() {
        if (!this.db) {
            throw new Error('Database not initialized. Call initialize() first.');
        }
        return this.db;
    }

    close() {
        if (this.db) {
            this.save();
            this.db.close();
            this.db = null;
        }
    }

    // Execute query
    exec(sql) {
        const db = this.getConnection();
        const result = db.exec(sql);
        this.save();
        return result;
    }

    // Get single row
    get(sql, params = []) {
        const db = this.getConnection();
        const stmt = db.prepare(sql);
        stmt.bind(params);

        if (stmt.step()) {
            const row = stmt.getAsObject();
            stmt.free();
            return row;
        }

        stmt.free();
        return null;
    }

    // Get all rows
    all(sql, params = []) {
        const db = this.getConnection();
        const stmt = db.prepare(sql);
        stmt.bind(params);

        const rows = [];
        while (stmt.step()) {
            rows.push(stmt.getAsObject());
        }

        stmt.free();
        return rows;
    }

    // Run insert/update/delete
    run(sql, params = [], skipSave = false) {
        const db = this.getConnection();
        const stmt = db.prepare(sql);
        stmt.bind(params);
        stmt.step();
        stmt.free();
        
        // Only save if not in a transaction (skipSave = true)
        if (!skipSave) {
            this.save();
        }

        return {
            changes: db.getRowsModified(),
            lastInsertRowid: null // sql.js doesn't provide this easily
        };
    }

    // Transaction helper - wraps operations in a transaction with single save at commit
    transaction(callback) {
        return () => {
            const db = this.getConnection();
            let transactionActive = false;
            
            try {
                db.run('BEGIN TRANSACTION');
                transactionActive = true;
                
                // Execute callback - all db.run() calls inside should use skipSave=true
                // We'll monkey-patch the run method temporarily
                const originalRun = this.run.bind(this);
                this.run = function(sql, params) {
                    return originalRun(sql, params, true); // Always skipSave during transaction
                };
                
                callback();
                
                // Restore original run method
                this.run = originalRun;
                
                db.run('COMMIT');
                transactionActive = false;
                this.save(); // Save only once after successful commit
            } catch (error) {
                if (transactionActive) {
                    try {
                        db.run('ROLLBACK');
                    } catch (rollbackError) {
                        // Ignore rollback errors if transaction already committed or never started
                        console.warn('Rollback warning:', rollbackError.message);
                    }
                }
                this.save();
                throw error;
            }
        };
    }
}

// Export singleton instance
const dbManager = new DatabaseManager();
module.exports = dbManager;
