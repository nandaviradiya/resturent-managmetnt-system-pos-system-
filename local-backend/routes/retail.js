const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const dbManager = require('../db/database');
const { authenticateToken } = require('./auth');

// All routes require authentication
router.use(authenticateToken);

// Search products
router.get('/products/search', (req, res) => {
    try {
        const { query } = req.query;

        if (!query) {
            return res.status(400).json({ success: false, error: 'Search query required' });
        }

        const products = dbManager.all(
            `SELECT * FROM products 
       WHERE name LIKE ? OR sku LIKE ? OR barcode LIKE ? 
       ORDER BY name 
       LIMIT 20`,
            [`%${query}%`, `%${query}%`, `%${query}%`]
        );

        res.json({ success: true, data: products });
    } catch (error) {
        console.error('Search products error:', error);
        res.status(500).json({ success: false, error: 'Failed to search products' });
    }
});

// Get product by barcode
router.get('/products/barcode/:barcode', (req, res) => {
    try {
        const { barcode } = req.params;

        const product = dbManager.get(
            'SELECT * FROM products WHERE barcode = ?',
            [barcode]
        );

        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        res.json({ success: true, data: product });
    } catch (error) {
        console.error('Get product by barcode error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch product' });
    }
});

// Create retail order (checkout)
router.post('/checkout', (req, res) => {
    try {
        const { items, payment_method } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ success: false, error: 'Cart is empty' });
        }

        const orderId = uuidv4();
        const orderNumber = `RT-${Date.now()}`;

        const transaction = dbManager.transaction(() => {
            // Create order
            dbManager.run(
                `INSERT INTO orders (id, order_number, type, user_id, status, payment_status) 
         VALUES (?, ?, 'retail', ?, 'completed', 'completed')`,
                [orderId, orderNumber, req.user.id]
            );

            let orderSubtotal = 0;

            // Add items and update inventory
            items.forEach(item => {
                const product = dbManager.get('SELECT * FROM products WHERE id = ?', [item.product_id]);

                if (!product) {
                    throw new Error(`Product ${item.product_id} not found`);
                }

                if (product.stock_quantity < item.quantity) {
                    throw new Error(`Insufficient stock for ${product.name}`);
                }

                const itemId = uuidv4();
                const subtotal = product.price * item.quantity;
                orderSubtotal += subtotal;

                // Add order item
                dbManager.run(
                    `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, subtotal) 
           VALUES (?, ?, ?, ?, ?, ?)`,
                    [itemId, orderId, item.product_id, item.quantity, product.price, subtotal]
                );

                // Update inventory
                dbManager.run(
                    'UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = datetime(\'now\') WHERE id = ?',
                    [item.quantity, item.product_id]
                );

                // Record inventory transaction
                const transId = uuidv4();
                dbManager.run(
                    `INSERT INTO inventory_transactions (id, product_id, type, quantity, reason, reference_id, user_id) 
           VALUES (?, ?, 'out', ?, 'Retail sale', ?, ?)`,
                    [transId, item.product_id, item.quantity, orderId, req.user.id]
                );
            });

            // Calculate totals
            const tax = orderSubtotal * 0.10; // 10% tax
            const total = orderSubtotal + tax;

            // Update order totals
            dbManager.run(
                `UPDATE orders 
         SET subtotal = ?, tax = ?, total = ?, updated_at = datetime('now') 
         WHERE id = ?`,
                [orderSubtotal, tax, total, orderId]
            );

            // Record payment
            const paymentId = uuidv4();
            dbManager.run(
                `INSERT INTO payments (id, order_id, method, amount) 
         VALUES (?, ?, ?, ?)`,
                [paymentId, orderId, payment_method, total]
            );
        });

        transaction();
        
        // Recalculate today's profits after payment
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // Calculate daily profit
            const payments = dbManager.all(
                `SELECT p.id, p.order_id, p.method, p.amount, p.created_at,
                        o.type, o.total as order_total
                 FROM payments p
                 JOIN orders o ON p.order_id = o.id
                 WHERE o.status = 'completed'
                 AND DATE(p.created_at) = ?`,
                [today]
            );
            
            if (payments && payments.length > 0) {
                let totalRevenue = 0;
                let totalCost = 0;
                let restaurantRevenue = 0;
                let retailRevenue = 0;
                const paymentMethods = {};
                const processedOrders = new Set();
                
                payments.forEach(payment => {
                    totalRevenue += payment.amount || 0;
                    
                    if (!paymentMethods[payment.method]) {
                        paymentMethods[payment.method] = 0;
                    }
                    paymentMethods[payment.method] += payment.amount;
                    
                    if (payment.type === 'restaurant') {
                        restaurantRevenue += payment.amount || 0;
                    } else if (payment.type === 'retail') {
                        retailRevenue += payment.amount || 0;
                    }
                    
                    if (!processedOrders.has(payment.order_id)) {
                        processedOrders.add(payment.order_id);
                        
                        const items = dbManager.all(
                            `SELECT oi.quantity, oi.unit_price, p.cost 
                             FROM order_items oi 
                             JOIN products p ON oi.product_id = p.id 
                             WHERE oi.order_id = ?`,
                            [payment.order_id]
                        );
                        
                        if (items) {
                            items.forEach(item => {
                                totalCost += (item.cost || 0) * item.quantity;
                            });
                        }
                    }
                });
                
                const dateObj = new Date(today);
                const profitData = {
                    day: dateObj.getDate(),
                    month: dateObj.getMonth() + 1,
                    year: dateObj.getFullYear(),
                    day_of_week: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dateObj.getDay()],
                    total_revenue: totalRevenue,
                    total_cost_of_goods: totalCost,
                    gross_profit: totalRevenue - totalCost,
                    operating_expenses: 0,
                    net_profit: totalRevenue - totalCost,
                    total_orders: processedOrders.size,
                    total_transactions: payments.length,
                    average_order_value: totalRevenue / processedOrders.size,
                    restaurant_revenue: restaurantRevenue,
                    retail_revenue: retailRevenue,
                    payment_breakdown: JSON.stringify(paymentMethods)
                };
                
                // Store daily profit
                const id = require('uuid').v4();
                dbManager.run(
                    `INSERT OR REPLACE INTO daily_profits 
                     (id, date, day, month, year, day_of_week,
                      total_revenue, total_cost_of_goods, gross_profit, 
                      operating_expenses, net_profit, total_orders, total_transactions,
                      average_order_value, restaurant_revenue, retail_revenue, 
                      payment_breakdown, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
                    [
                        id, today,
                        profitData.day, profitData.month, profitData.year, profitData.day_of_week,
                        profitData.total_revenue, profitData.total_cost_of_goods, profitData.gross_profit,
                        profitData.operating_expenses, profitData.net_profit,
                        profitData.total_orders, profitData.total_transactions,
                        profitData.average_order_value,
                        profitData.restaurant_revenue, profitData.retail_revenue,
                        profitData.payment_breakdown
                    ]
                );
                
                console.log('✅ Daily profit recalculated for retail payment:', today);
            }
        } catch (error) {
            console.error('Failed to recalculate daily profit after retail payment:', error);
        }

        // Get complete order
        const order = dbManager.get('SELECT * FROM orders WHERE id = ?', [orderId]);
        const orderItems = dbManager.all(
            `SELECT oi.*, p.name as product_name 
       FROM order_items oi 
       JOIN products p ON oi.product_id = p.id 
       WHERE oi.order_id = ?`,
            [orderId]
        );

        res.json({
            success: true,
            data: {
                ...order,
                items: orderItems
            }
        });
    } catch (error) {
        console.error('Checkout error:', error);
        res.status(500).json({ success: false, error: error.message || 'Checkout failed' });
    }
});

// Get all products
router.get('/products', (req, res) => {
    try {
        const { category } = req.query;

        let query = 'SELECT * FROM products';
        let params = [];

        if (category) {
            query += ' WHERE category = ?';
            params.push(category);
        }

        query += ' ORDER BY name';

        const products = dbManager.all(query, params);
        res.json({ success: true, data: products });
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch products' });
    }
});

// Get product categories
router.get('/categories', (req, res) => {
    try {
        const categories = dbManager.all(
            'SELECT DISTINCT category FROM products ORDER BY category'
        );
        res.json({ success: true, data: categories.map(c => c.category) });
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch categories' });
    }
});

module.exports = router;
