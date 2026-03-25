// Shared constants across the application

module.exports = {
    // User Roles
    ROLES: {
        ADMIN: 'admin',
        MANAGER: 'manager',
        CASHIER: 'cashier',
        WAITER: 'waiter'
    },

    // Table Statuses
    TABLE_STATUS: {
        AVAILABLE: 'available',
        OCCUPIED: 'occupied',
        RESERVED: 'reserved',
        CLEANING: 'cleaning'
    },

    // Order Statuses
    ORDER_STATUS: {
        PENDING: 'pending',
        PREPARING: 'preparing',
        READY: 'ready',
        SERVED: 'served',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled'
    },

    // Payment Methods
    PAYMENT_METHODS: {
        CASH: 'cash',
        CARD: 'card',
        SPLIT: 'split'
    },

    // Payment Statuses
    PAYMENT_STATUS: {
        PENDING: 'pending',
        PARTIAL: 'partial',
        COMPLETED: 'completed',
        REFUNDED: 'refunded'
    },

    // Sync Statuses
    SYNC_STATUS: {
        PENDING: 'pending',
        SYNCED: 'synced',
        FAILED: 'failed'
    },

    // API Configuration
    API: {
        LOCAL_PORT: 3001,
        CLOUD_PORT: 3002,
        LOCAL_BASE_URL: 'http://localhost:3001/api',
        TIMEOUT: 30000
    },

    // Sync Configuration
    SYNC: {
        INTERVAL: 30000, // 30 seconds
        RETRY_LIMIT: 3,
        BATCH_SIZE: 100
    },

    // Inventory
    INVENTORY: {
        LOW_STOCK_THRESHOLD: 10,
        UNITS: ['pcs', 'kg', 'g', 'l', 'ml', 'box', 'pack']
    },

    // Tax Configuration
    TAX: {
        DEFAULT_RATE: 0.10, // 10%
        RATES: {
            FOOD: 0.05,
            BEVERAGE: 0.10,
            RETAIL: 0.10
        }
    },

    // Printer Configuration
    PRINTER: {
        PAPER_WIDTH: 48, // characters
        ENCODING: 'utf8',
        TIMEOUT: 5000
    },

    // Report Types
    REPORT_TYPES: {
        SALES: 'sales',
        INVENTORY: 'inventory',
        TAX: 'tax'
    },

    // Export Formats
    EXPORT_FORMATS: {
        CSV: 'csv',
        PDF: 'pdf'
    },

    // Permissions
    PERMISSIONS: {
        [this.ROLES?.ADMIN || 'admin']: [
            'manage_users',
            'manage_products',
            'manage_tables',
            'process_orders',
            'process_payments',
            'view_reports',
            'manage_settings',
            'manage_inventory'
        ],
        [this.ROLES?.MANAGER || 'manager']: [
            'manage_products',
            'manage_tables',
            'process_orders',
            'process_payments',
            'view_reports',
            'manage_inventory'
        ],
        [this.ROLES?.CASHIER || 'cashier']: [
            'process_orders',
            'process_payments'
        ],
        [this.ROLES?.WAITER || 'waiter']: [
            'manage_tables',
            'process_orders'
        ]
    }
};
