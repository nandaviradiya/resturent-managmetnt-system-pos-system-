const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const dbManager = require('../db/database');
const { authenticateToken } = require('./auth');

// Import profit calculation functions from reports module
const reportsModule = require('./reports');
const { calculateDailyProfit, storeDailyProfit } = (function() {
    // We need to access these functions - they're defined in reports.js
    // Since we can't directly export them, we'll create wrapper functions
    return {
        calculateDailyProfit: (date) => {
            const startDate = date + ' 00:00:00';
            const endDate = date + ' 23:59:59';
            
            const payments = dbManager.all(
                `SELECT p.id, p.order_id, p.method, p.amount, p.created_at,
                        o.type, o.total as order_total
                 FROM payments p
                 JOIN orders o ON p.order_id = o.id
                 WHERE o.status = 'completed'
                 AND DATE(p.created_at) = ?`,
                [date]
            );
            
            if (!payments || payments.length === 0) return null;
            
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
            
            const dateObj = new Date(date);
            return {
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
        },
        storeDailyProfit: (date, profitData) => {
            const id = uuidv4();
            dbManager.run(
                `INSERT OR REPLACE INTO daily_profits 
                 (id, date, day, month, year, day_of_week,
                  total_revenue, total_cost_of_goods, gross_profit, 
                  operating_expenses, net_profit, total_orders, total_transactions,
                  average_order_value, restaurant_revenue, retail_revenue, 
                  payment_breakdown, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
                [
                    id, date,
                    profitData.day, profitData.month, profitData.year, profitData.day_of_week,
                    profitData.total_revenue, profitData.total_cost_of_goods, profitData.gross_profit,
                    profitData.operating_expenses, profitData.net_profit,
                    profitData.total_orders, profitData.total_transactions,
                    profitData.average_order_value,
                    profitData.restaurant_revenue, profitData.retail_revenue,
                    profitData.payment_breakdown
                ]
            );
            
            // Recalculate monthly and yearly summaries
            recalculateMonthlyProfit(profitData.month, profitData.year);
            recalculateYearlyProfit(profitData.year);
        }
    };
    
    function recalculateMonthlyProfit(month, year) {
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const monthName = months[month - 1];
        
        const dailyProfits = dbManager.all(
            `SELECT * FROM daily_profits WHERE month = ? AND year = ? ORDER BY date`,
            [month, year]
        );
        
        if (!dailyProfits || dailyProfits.length === 0) return;
        
        let totalRevenue = 0, totalCost = 0, grossProfit = 0, operatingExpenses = 0, netProfit = 0;
        let totalOrders = 0, totalTransactions = 0, restaurantRevenue = 0, retailRevenue = 0;
        const paymentMethods = {};
        
        dailyProfits.forEach(day => {
            totalRevenue += day.total_revenue || 0;
            totalCost += day.total_cost_of_goods || 0;
            grossProfit += day.gross_profit || 0;
            operatingExpenses += day.operating_expenses || 0;
            netProfit += day.net_profit || 0;
            totalOrders += day.total_orders || 0;
            totalTransactions += day.total_transactions || 0;
            restaurantRevenue += day.restaurant_revenue || 0;
            retailRevenue += day.retail_revenue || 0;
            
            if (day.payment_breakdown) {
                try {
                    const payments = JSON.parse(day.payment_breakdown);
                    Object.keys(payments).forEach(method => {
                        if (!paymentMethods[method]) paymentMethods[method] = 0;
                        paymentMethods[method] += payments[method];
                    });
                } catch (e) {}
            }
        });
        
        const daysActive = dailyProfits.length;
        const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
        const avgDailyRevenue = totalRevenue / daysActive;
        const avgDailyProfit = netProfit / daysActive;
        
        const id = uuidv4();
        dbManager.run(
            `INSERT OR REPLACE INTO monthly_profits 
             (id, month, year, month_name,
              total_revenue, total_cost_of_goods, gross_profit,
              operating_expenses, net_profit, total_orders, total_transactions,
              average_order_value, days_active,
              restaurant_revenue, retail_revenue,
              avg_daily_revenue, avg_daily_profit,
              payment_breakdown, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
            [
                id, month, year, monthName,
                totalRevenue, totalCost, grossProfit,
                operatingExpenses, netProfit,
                totalOrders, totalTransactions,
                averageOrderValue, daysActive,
                restaurantRevenue, retailRevenue,
                avgDailyRevenue, avgDailyProfit,
                JSON.stringify(paymentMethods)
            ]
        );
    }
    
    function recalculateYearlyProfit(year) {
        const monthlyProfits = dbManager.all(
            `SELECT * FROM monthly_profits WHERE year = ? ORDER BY month`,
            [year]
        );
        
        if (!monthlyProfits || monthlyProfits.length === 0) return;
        
        let totalRevenue = 0, totalCost = 0, grossProfit = 0, operatingExpenses = 0, netProfit = 0;
        let totalOrders = 0, totalTransactions = 0, restaurantRevenue = 0, retailRevenue = 0;
        const paymentMethods = {};
        let bestMonth = '', bestMonthProfit = 0;
        
        monthlyProfits.forEach(month => {
            totalRevenue += month.total_revenue || 0;
            totalCost += month.total_cost_of_goods || 0;
            grossProfit += month.gross_profit || 0;
            operatingExpenses += month.operating_expenses || 0;
            netProfit += month.net_profit || 0;
            totalOrders += month.total_orders || 0;
            totalTransactions += month.total_transactions || 0;
            restaurantRevenue += month.restaurant_revenue || 0;
            retailRevenue += month.retail_revenue || 0;
            
            if (month.net_profit > bestMonthProfit) {
                bestMonthProfit = month.net_profit;
                bestMonth = month.month_name;
            }
            
            if (month.payment_breakdown) {
                try {
                    const payments = JSON.parse(month.payment_breakdown);
                    Object.keys(payments).forEach(method => {
                        if (!paymentMethods[method]) paymentMethods[method] = 0;
                        paymentMethods[method] += payments[method];
                    });
                } catch (e) {}
            }
        });
        
        const monthsActive = monthlyProfits.length;
        const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
        const avgMonthlyRevenue = totalRevenue / monthsActive;
        const avgMonthlyProfit = netProfit / monthsActive;
        
        const id = uuidv4();
        dbManager.run(
            `INSERT OR REPLACE INTO yearly_profits 
             (id, year,
              total_revenue, total_cost_of_goods, gross_profit,
              operating_expenses, net_profit, total_orders, total_transactions,
              average_order_value, months_active,
              restaurant_revenue, retail_revenue,
              avg_monthly_revenue, avg_monthly_profit,
              best_month, best_month_profit,
              payment_breakdown, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
            [
                id, year,
                totalRevenue, totalCost, grossProfit,
                operatingExpenses, netProfit,
                totalOrders, totalTransactions,
                averageOrderValue, monthsActive,
                restaurantRevenue, retailRevenue,
                avgMonthlyRevenue, avgMonthlyProfit,
                bestMonth, bestMonthProfit,
                JSON.stringify(paymentMethods)
            ]
        );
    }
})();

// All routes require authentication
router.use(authenticateToken);

// Get all tables
router.get('/tables', (req, res) => {
    try {
        const tables = dbManager.all('SELECT * FROM tables ORDER BY table_number');

        // Add order details for each table
        const tablesWithOrders = tables.map(table => {
            if (table.current_order_id) {
                const order = dbManager.get('SELECT * FROM orders WHERE id = ?', [table.current_order_id]);
                if (order) {
                    const items = dbManager.all(
                        `SELECT oi.*, p.name as product_name 
                         FROM order_items oi 
                         JOIN products p ON oi.product_id = p.id 
                         WHERE oi.order_id = ?`,
                        [order.id]
                    );
                    order.items = items;
                    return { ...table, current_order: order };
                }
            }
            return table;
        });

        console.log('Fetching tables, found', tablesWithOrders.length, 'tables');
        const readyTables = tablesWithOrders.filter(t => t.current_order?.status === 'ready_for_payment');
        console.log('Tables ready for payment:', readyTables.length);

        res.json({ success: true, data: tablesWithOrders });
    } catch (error) {
        console.error('Get tables error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch tables' });
    }
});

// Get single table
router.get('/tables/:id', (req, res) => {
    try {
        const table = dbManager.get('SELECT * FROM tables WHERE id = ?', [req.params.id]);

        if (!table) {
            return res.status(404).json({ success: false, error: 'Table not found' });
        }

        // Get current order if exists
        if (table.current_order_id) {
            const order = dbManager.get('SELECT * FROM orders WHERE id = ?', [table.current_order_id]);
            const items = dbManager.all(
                `SELECT oi.*, p.name as product_name 
         FROM order_items oi 
         JOIN products p ON oi.product_id = p.id 
         WHERE oi.order_id = ? `,
                [table.current_order_id]
            );
            table.current_order = { ...order, items };
        }

        res.json({ success: true, data: table });
    } catch (error) {
        console.error('Get table error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch table' });
    }
});

// Update table status (waiter only)
router.patch('/tables/:id/status', (req, res) => {
    try {
        // Only waiters can change table status
        if (req.user.role !== 'waiter') {
            return res.status(403).json({
                success: false,
                error: 'Only waiters can change table status'
            });
        }

        const { id } = req.params;
        const { status } = req.body;

        // Only allow changing between available and occupied
        if (!['available', 'occupied'].includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Can only change status to available or occupied'
            });
        }

        const table = dbManager.get('SELECT * FROM tables WHERE id = ?', [id]);

        if (!table) {
            return res.status(404).json({ success: false, error: 'Table not found' });
        }

        // If changing to occupied and no order exists, create one
        if (status === 'occupied' && !table.current_order_id) {
            const orderId = uuidv4();
            const orderNumber = `R - ${Date.now()}`;

            try {
                const transaction = dbManager.transaction(() => {
                    // Create order
                    dbManager.run(
                        `INSERT INTO orders(id, order_number, type, table_id, user_id, status)
VALUES(?, ?, 'restaurant', ?, ?, 'pending')`,
                        [orderId, orderNumber, id, req.user.id]
                    );

                    // Update table
                    dbManager.run(
                        `UPDATE tables 
                         SET status = ?, current_order_id = ?, updated_at = datetime('now') 
                         WHERE id = ? `,
                        [status, orderId, id]
                    );
                });

                transaction();
            } catch (error) {
                console.error('Transaction error:', error);
                // If transaction fails, try direct insert as fallback
                if (!dbManager.get('SELECT * FROM orders WHERE id = ?', [orderId])) {
                    dbManager.run(
                        `INSERT INTO orders(id, order_number, type, table_id, user_id, status)
VALUES(?, ?, 'restaurant', ?, ?, 'pending')`,
                        [orderId, orderNumber, id, req.user.id]
                    );
                }
                dbManager.run(
                    `UPDATE tables 
                     SET status = ?, current_order_id = ?, updated_at = datetime('now') 
                     WHERE id = ? `,
                    [status, orderId, id]
                );
            }
        } else if (status === 'available') {
            // Clear table when setting to available
            dbManager.run(
                `UPDATE tables 
                 SET status = ?, current_order_id = NULL, updated_at = datetime('now') 
                 WHERE id = ? `,
                [status, id]
            );
        } else {
            // Just update status
            dbManager.run(
                `UPDATE tables 
                 SET status = ?, updated_at = datetime('now') 
                 WHERE id = ? `,
                [status, id]
            );
        }

        const updatedTable = dbManager.get('SELECT * FROM tables WHERE id = ?', [id]);

        // Add order details if occupied
        if (updatedTable.current_order_id) {
            const order = dbManager.get('SELECT * FROM orders WHERE id = ?', [updatedTable.current_order_id]);
            if (order) {
                updatedTable.current_order = order;
            }
        }

        res.json({ success: true, data: updatedTable });
    } catch (error) {
        console.error('Update table status error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update table status: ' + error.message
        });
    }
});

// Open/Seat table
router.post('/tables/:id/open', (req, res) => {
    try {
        const { id } = req.params;
        const { guests } = req.body;

        // Create new order
        const orderId = uuidv4();
        const orderNumber = `R - ${Date.now()} `;

        const transaction = dbManager.transaction(() => {
            // Create order
            dbManager.run(
                `INSERT INTO orders(id, order_number, type, table_id, user_id, status)
VALUES(?, ?, 'restaurant', ?, ?, 'pending')`,
                [orderId, orderNumber, id, req.user.id]
            );

            // Update table status
            dbManager.run(
                `UPDATE tables 
         SET status = 'occupied', current_order_id = ?, updated_at = datetime('now') 
         WHERE id = ? `,
                [orderId, id]
            );
        });

        transaction();

        const table = dbManager.get('SELECT * FROM tables WHERE id = ?', [id]);
        res.json({ success: true, data: table });
    } catch (error) {
        console.error('Open table error:', error);
        res.status(500).json({ success: false, error: 'Failed to open table' });
    }
});

// Add item to order
router.post('/orders/:orderId/items', (req, res) => {
    try {
        const { orderId } = req.params;
        const { product_id, quantity, notes } = req.body;

        // Get product
        const product = dbManager.get('SELECT * FROM products WHERE id = ?', [product_id]);

        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        const itemId = uuidv4();
        const subtotal = product.price * quantity;

        const transaction = dbManager.transaction(() => {
            // Add order item
            dbManager.run(
                `INSERT INTO order_items(id, order_id, product_id, quantity, unit_price, subtotal, notes)
VALUES(?, ?, ?, ?, ?, ?, ?)`,
                [itemId, orderId, product_id, quantity, product.price, subtotal, notes || null]
            );

            // Update order totals
            const orderItems = dbManager.all(
                'SELECT SUM(subtotal) as total FROM order_items WHERE order_id = ?',
                [orderId]
            );
            const orderSubtotal = orderItems[0].total || 0;
            const tax = orderSubtotal * 0.10; // 10% tax
            const total = orderSubtotal + tax;

            dbManager.run(
                `UPDATE orders 
         SET subtotal = ?, tax = ?, total = ?, updated_at = datetime('now') 
         WHERE id = ? `,
                [orderSubtotal, tax, total, orderId]
            );

            // When items are added, ensure order status is at least 'pending'
            dbManager.run(
                `UPDATE orders 
         SET status = CASE WHEN status IN ('completed', 'cancelled') THEN status ELSE 'pending' END, updated_at = datetime('now') 
         WHERE id = ?`,
                [orderId]
            );
        });

        transaction();

        const items = dbManager.all(
            `SELECT oi.*, p.name as product_name 
       FROM order_items oi 
       JOIN products p ON oi.product_id = p.id 
       WHERE oi.order_id = ? `,
            [orderId]
        );

        res.json({ success: true, data: items });
    } catch (error) {
        console.error('Add item error:', error);
        res.status(500).json({ success: false, error: 'Failed to add item: ' + error.message });
    }
});

// Remove item from order
router.delete('/orders/:orderId/items/:itemId', (req, res) => {
    try {
        const { orderId, itemId } = req.params;

        const transaction = dbManager.transaction(() => {
            // Delete item
            dbManager.run('DELETE FROM order_items WHERE id = ? AND order_id = ?', [itemId, orderId]);

            // Recalculate order totals
            const orderItems = dbManager.all(
                'SELECT SUM(subtotal) as total FROM order_items WHERE order_id = ?',
                [orderId]
            );
            const orderSubtotal = orderItems[0].total || 0;
            const tax = orderSubtotal * 0.10;
            const total = orderSubtotal + tax;

            dbManager.run(
                `UPDATE orders 
         SET subtotal = ?, tax = ?, total = ?, updated_at = datetime('now') 
         WHERE id = ? `,
                [orderSubtotal, tax, total, orderId]
            );
        });

        transaction();

        res.json({ success: true, message: 'Item removed' });
    } catch (error) {
        console.error('Remove item error:', error);
        res.status(500).json({ success: false, error: 'Failed to remove item' });
    }
});

// Update order status
router.patch('/orders/:orderId/status', (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        dbManager.run(
            `UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ? `,
            [status, orderId]
        );

        res.json({ success: true, message: 'Order status updated' });
    } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({ success: false, error: 'Failed to update order status' });
    }
});

// Kitchen: list active restaurant orders for cooks
router.get('/kitchen/orders', (req, res) => {
    try {
        if (!['cook', 'admin', 'manager'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Kitchen access restricted to cook, manager, or admin'
            });
        }

        const orders = dbManager.all(
            `SELECT o.*, t.table_number 
             FROM orders o
             LEFT JOIN tables t ON o.table_id = t.id
             WHERE o.type = 'restaurant'
               AND o.status IN ('pending', 'preparing', 'ready')
             ORDER BY o.created_at`
        );

        const ordersWithItems = orders.map(order => {
            const items = dbManager.all(
                `SELECT oi.*, p.name as product_name 
                 FROM order_items oi 
                 JOIN products p ON oi.product_id = p.id 
                 WHERE oi.order_id = ?`,
                [order.id]
            );
            return { ...order, items };
        });

        res.json({ success: true, data: ordersWithItems });
    } catch (error) {
        console.error('Get kitchen orders error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch kitchen orders' });
    }
});

// Kitchen: take order into preparation
router.post('/kitchen/orders/:orderId/take', (req, res) => {
    try {
        if (!['cook', 'admin', 'manager'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Only kitchen users can take orders'
            });
        }

        const { orderId } = req.params;

        dbManager.run(
            `UPDATE orders 
             SET status = 'preparing', updated_at = datetime('now') 
             WHERE id = ?`,
            [orderId]
        );

        res.json({ success: true, message: 'Order taken by kitchen' });
    } catch (error) {
        console.error('Kitchen take order error:', error);
        res.status(500).json({ success: false, error: 'Failed to take order' });
    }
});

// Kitchen: mark order as ready for waiter pickup
router.post('/kitchen/orders/:orderId/ready', (req, res) => {
    try {
        if (!['cook', 'admin', 'manager'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Only kitchen users can mark orders ready'
            });
        }

        const { orderId } = req.params;

        dbManager.run(
            `UPDATE orders 
             SET status = 'ready', updated_at = datetime('now') 
             WHERE id = ?`,
            [orderId]
        );

        res.json({ success: true, message: 'Order marked ready for waiter' });
    } catch (error) {
        console.error('Kitchen ready order error:', error);
        res.status(500).json({ success: false, error: 'Failed to mark order ready' });
    }
});

// Mark order as ready for payment (waiter closes bill)
router.post('/tables/:id/ready-for-payment', (req, res) => {
    try {
        const { id } = req.params;
        console.log('Ready for payment request for table:', id);
        console.log('User:', req.user);

        const table = dbManager.get('SELECT * FROM tables WHERE id = ?', [id]);

        if (!table) {
            console.log('Table not found:', id);
            return res.status(404).json({ success: false, error: 'Table not found' });
        }

        if (!table.current_order_id) {
            console.log('No active order on table:', id);
            return res.status(400).json({ success: false, error: 'No active order on this table' });
        }

        // Update order status to 'ready_for_payment'
        console.log('Updating order status to ready_for_payment:', table.current_order_id);
        dbManager.run(
            `UPDATE orders SET status = 'ready_for_payment', updated_at = datetime('now') WHERE id = ?`,
            [table.current_order_id]
        );

        // Keep the table as 'occupied' with current_order_id so cashier can see it
        // The table will only be cleared when cashier processes the payment
        dbManager.run(
            `UPDATE tables SET status = 'occupied', updated_at = datetime('now') WHERE id = ?`,
            [id]
        );

        const updatedTable = dbManager.get('SELECT * FROM tables WHERE id = ?', [id]);
        // Attach the order for the response
        if (updatedTable.current_order_id) {
            const order = dbManager.get('SELECT * FROM orders WHERE id = ?', [updatedTable.current_order_id]);
            if (order) updatedTable.current_order = order;
        }
        console.log('Order marked as ready for payment successfully');
        console.log('Table status kept as:', updatedTable.status);
        console.log('Order status:', updatedTable.current_order?.status);

        res.json({
            success: true,
            message: 'Bill sent to cashier for payment',
            data: updatedTable
        });
    } catch (error) {
        console.error('Ready for payment error:', error);
        res.status(500).json({ success: false, error: 'Failed to mark as ready for payment' });
    }
});

// Close table (complete payment)
router.post('/tables/:id/close', (req, res) => {
    try {
        const { id } = req.params;
        const { payment_method, amount } = req.body;

        const table = dbManager.get('SELECT * FROM tables WHERE id = ?', [id]);

        if (!table || !table.current_order_id) {
            return res.status(400).json({ success: false, error: 'No active order on this table' });
        }

        const order = dbManager.get('SELECT * FROM orders WHERE id = ?', [table.current_order_id]);

        const transaction = dbManager.transaction(() => {
            // Record payment
            const paymentId = uuidv4();
            dbManager.run(
                `INSERT INTO payments(id, order_id, method, amount)
VALUES(?, ?, ?, ?)`,
                [paymentId, order.id, payment_method, amount || order.total]
            );

            // Update order
            dbManager.run(
                `UPDATE orders 
         SET status = 'completed', payment_status = 'completed', updated_at = datetime('now') 
         WHERE id = ? `,
                [order.id]
            );

            // Deduct inventory
            const items = dbManager.all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
            items.forEach(item => {
                dbManager.run(
                    'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
                    [item.quantity, item.product_id]
                );

                // Record inventory transaction
                const transId = uuidv4();
                dbManager.run(
                    `INSERT INTO inventory_transactions(id, product_id, type, quantity, reason, reference_id, user_id)
VALUES(?, ?, 'out', ?, 'Restaurant sale', ?, ?)`,
                    [transId, item.product_id, item.quantity, order.id, req.user.id]
                );
            });

            // Clear table
            dbManager.run(
                `UPDATE tables 
         SET status = 'available', current_order_id = NULL, updated_at = datetime('now') 
         WHERE id = ? `,
                [id]
            );
            
            // Trigger daily profit recalculation for today
            const today = new Date().toISOString().split('T')[0];
            const reportsRoute = require('./reports');
            // We'll call the function directly from reports module
            // This will be imported at the top of the file
        });

        transaction();
        
        // Recalculate today's profits after payment
        try {
            const today = new Date().toISOString().split('T')[0];
            const profitData = calculateDailyProfit(today);
            if (profitData) {
                storeDailyProfit(today, profitData);
                console.log('✅ Daily profit recalculated:', today);
            }
        } catch (error) {
            console.error('Failed to recalculate daily profit:', error);
        }

        res.json({ success: true, message: 'Table closed successfully' });
    } catch (error) {
        console.error('Close table error:', error);
        res.status(500).json({ success: false, error: 'Failed to close table' });
    }
});

// Split table
router.post('/tables/:id/split', (req, res) => {
    try {
        const { id } = req.params;
        const { items_for_new_table } = req.body; // Array of item IDs

        const table = dbManager.get('SELECT * FROM tables WHERE id = ?', [id]);

        if (!table || !table.current_order_id) {
            return res.status(400).json({ success: false, error: 'No active order on this table' });
        }

        // Find available table
        const availableTable = dbManager.get(
            "SELECT * FROM tables WHERE status = 'available' LIMIT 1"
        );

        if (!availableTable) {
            return res.status(400).json({ success: false, error: 'No available tables for split' });
        }

        const newOrderId = uuidv4();
        const newOrderNumber = `R - ${Date.now()} `;

        const transaction = dbManager.transaction(() => {
            // Create new order
            dbManager.run(
                `INSERT INTO orders(id, order_number, type, table_id, user_id, status)
VALUES(?, ?, 'restaurant', ?, ?, 'pending')`,
                [newOrderId, newOrderNumber, availableTable.id, req.user.id]
            );

            // Move items to new order
            items_for_new_table.forEach(itemId => {
                dbManager.run(
                    'UPDATE order_items SET order_id = ? WHERE id = ?',
                    [newOrderId, itemId]
                );
            });

            // Recalculate both orders
            [table.current_order_id, newOrderId].forEach(orderId => {
                const orderItems = dbManager.all(
                    'SELECT SUM(subtotal) as total FROM order_items WHERE order_id = ?',
                    [orderId]
                );
                const orderSubtotal = orderItems[0].total || 0;
                const tax = orderSubtotal * 0.10;
                const total = orderSubtotal + tax;

                dbManager.run(
                    `UPDATE orders 
           SET subtotal = ?, tax = ?, total = ?, updated_at = datetime('now') 
           WHERE id = ? `,
                    [orderSubtotal, tax, total, orderId]
                );
            });

            // Update new table
            dbManager.run(
                `UPDATE tables 
         SET status = 'occupied', current_order_id = ?, updated_at = datetime('now') 
         WHERE id = ? `,
                [newOrderId, availableTable.id]
            );
        });

        transaction();

        res.json({
            success: true,
            data: {
                original_table: id,
                new_table: availableTable.id
            }
        });
    } catch (error) {
        console.error('Split table error:', error);
        res.status(500).json({ success: false, error: 'Failed to split table' });
    }
});

module.exports = router;
