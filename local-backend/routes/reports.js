const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { spawn } = require('child_process');
const path = require('path');
const dbManager = require('../db/database');
const { authenticateToken } = require('./auth');

// All routes require authentication
router.use(authenticateToken);

// Helper function to get day name from date string
function getDayName(dateString) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const date = new Date(dateString);
    return days[date.getDay()];
}

// Helper function to get month name from month number
function getMonthName(monthNumber) {
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[monthNumber - 1];
}

// Helper function to calculate daily profit based on bills paid (payments received)
function calculateDailyProfit(date) {
    const startDate = date + ' 00:00:00';
    const endDate = date + ' 23:59:59';

    // Get all payments received for the date from completed orders
    const payments = dbManager.all(
        `SELECT p.id, p.order_id, p.method, p.amount, p.created_at,
                o.type, o.total as order_total
         FROM payments p
         JOIN orders o ON p.order_id = o.id
         WHERE o.status = 'completed'
         AND DATE(p.created_at) = ?`,
        [date]
    );

    if (!payments || payments.length === 0) {
        return null;
    }

    let totalRevenue = 0;
    let totalCost = 0;
    let restaurantRevenue = 0;
    let retailRevenue = 0;
    const paymentMethods = {};
    const processedOrders = new Set();

    payments.forEach(payment => {
        // Track payment methods (sum all partial payment amounts)
        if (!paymentMethods[payment.method]) {
            paymentMethods[payment.method] = 0;
        }
        paymentMethods[payment.method] += payment.amount;

        // Only process each ORDER once to avoid double-counting split bills
        if (!processedOrders.has(payment.order_id)) {
            processedOrders.add(payment.order_id);

            // Use order.total (not payment.amount) so split bills aren't counted twice
            totalRevenue += payment.order_total || 0;

            // Track order type for revenue split
            if (payment.type === 'restaurant') {
                restaurantRevenue += payment.order_total || 0;
            } else if (payment.type === 'retail') {
                retailRevenue += payment.order_total || 0;
            }

            // Get order items to calculate cost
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

    const totalOrders = processedOrders.size;
    const totalTransactions = payments.length;
    const grossProfit = totalRevenue - totalCost;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const dateObj = new Date(date);
    const day = dateObj.getDate();
    const month = dateObj.getMonth() + 1;
    const year = dateObj.getFullYear();
    const dayOfWeek = getDayName(date);

    return {
        day: day,
        month: month,
        year: year,
        day_of_week: dayOfWeek,
        total_revenue: totalRevenue,
        total_cost_of_goods: totalCost,
        gross_profit: grossProfit,
        operating_expenses: 0, // Can be added later for expense tracking
        net_profit: grossProfit, // Same as gross profit if no operating expenses
        total_orders: totalOrders,
        total_transactions: totalTransactions,
        average_order_value: averageOrderValue,
        restaurant_revenue: restaurantRevenue,
        retail_revenue: retailRevenue,
        payment_breakdown: JSON.stringify(paymentMethods)
    };
}

// Store or update daily profit
function storeDailyProfit(date, profitData) {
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
            id,
            date,
            profitData.day,
            profitData.month,
            profitData.year,
            profitData.day_of_week,
            profitData.total_revenue,
            profitData.total_cost_of_goods,
            profitData.gross_profit,
            profitData.operating_expenses,
            profitData.net_profit,
            profitData.total_orders,
            profitData.total_transactions,
            profitData.average_order_value,
            profitData.restaurant_revenue,
            profitData.retail_revenue,
            profitData.payment_breakdown
        ]
    );

    // After storing daily profit, recalculate monthly and yearly summaries
    recalculateMonthlyProfit(profitData.month, profitData.year);
    recalculateYearlyProfit(profitData.year);
}

// Calculate and store monthly profit summary
function recalculateMonthlyProfit(month, year) {
    const monthName = getMonthName(month);

    // Get all daily profits for this month
    const dailyProfits = dbManager.all(
        `SELECT * FROM daily_profits 
         WHERE month = ? AND year = ?
         ORDER BY date`,
        [month, year]
    );

    if (!dailyProfits || dailyProfits.length === 0) {
        return;
    }

    // Aggregate data
    let totalRevenue = 0;
    let totalCost = 0;
    let grossProfit = 0;
    let operatingExpenses = 0;
    let netProfit = 0;
    let totalOrders = 0;
    let totalTransactions = 0;
    let restaurantRevenue = 0;
    let retailRevenue = 0;
    const paymentMethods = {};
    let avgOrderValueSum = 0;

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
        avgOrderValueSum += day.average_order_value || 0;

        // Merge payment breakdowns
        if (day.payment_breakdown) {
            try {
                const payments = JSON.parse(day.payment_breakdown);
                Object.keys(payments).forEach(method => {
                    if (!paymentMethods[method]) {
                        paymentMethods[method] = 0;
                    }
                    paymentMethods[method] += payments[method];
                });
            } catch (e) {
                console.error('Error parsing payment breakdown:', e);
            }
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
            id,
            month,
            year,
            monthName,
            totalRevenue,
            totalCost,
            grossProfit,
            operatingExpenses,
            netProfit,
            totalOrders,
            totalTransactions,
            averageOrderValue,
            daysActive,
            restaurantRevenue,
            retailRevenue,
            avgDailyRevenue,
            avgDailyProfit,
            JSON.stringify(paymentMethods)
        ]
    );
}

// Calculate and store yearly profit summary
function recalculateYearlyProfit(year) {
    // Get all monthly profits for this year
    const monthlyProfits = dbManager.all(
        `SELECT * FROM monthly_profits 
         WHERE year = ?
         ORDER BY month`,
        [year]
    );

    if (!monthlyProfits || monthlyProfits.length === 0) {
        return;
    }

    // Aggregate data
    let totalRevenue = 0;
    let totalCost = 0;
    let grossProfit = 0;
    let operatingExpenses = 0;
    let netProfit = 0;
    let totalOrders = 0;
    let totalTransactions = 0;
    let restaurantRevenue = 0;
    let retailRevenue = 0;
    const paymentMethods = {};
    let bestMonth = '';
    let bestMonthProfit = 0;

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

        // Track best month
        if (month.net_profit > bestMonthProfit) {
            bestMonthProfit = month.net_profit;
            bestMonth = month.month_name;
        }

        // Merge payment breakdowns
        if (month.payment_breakdown) {
            try {
                const payments = JSON.parse(month.payment_breakdown);
                Object.keys(payments).forEach(method => {
                    if (!paymentMethods[method]) {
                        paymentMethods[method] = 0;
                    }
                    paymentMethods[method] += payments[method];
                });
            } catch (e) {
                console.error('Error parsing payment breakdown:', e);
            }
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
            id,
            year,
            totalRevenue,
            totalCost,
            grossProfit,
            operatingExpenses,
            netProfit,
            totalOrders,
            totalTransactions,
            averageOrderValue,
            monthsActive,
            restaurantRevenue,
            retailRevenue,
            avgMonthlyRevenue,
            avgMonthlyProfit,
            bestMonth,
            bestMonthProfit,
            JSON.stringify(paymentMethods)
        ]
    );
}

// Endpoint to recalculate today's profit
router.post('/recalculate-today', (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const profitData = calculateDailyProfit(today);

        if (!profitData) {
            return res.json({
                success: true,
                message: 'No completed orders today',
                data: null
            });
        }

        storeDailyProfit(today, profitData);

        res.json({
            success: true,
            message: 'Today\'s profit recalculated',
            data: {
                date: today,
                ...profitData
            }
        });
    } catch (error) {
        console.error('Recalculate today error:', error);
        res.status(500).json({ success: false, error: 'Failed to recalculate profit' });
    }
});

// Get P&L report for date range — reads from stored daily_profits table
// (populated by the Profit Dashboard). Returns empty if profit board has been reset.
router.get('/pnl', (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        // Build WHERE filter on the stored daily_profits table
        let whereClause = '1=1';
        const params = [];

        if (start_date) {
            whereClause += ' AND date >= ?';
            params.push(start_date);
        }
        if (end_date) {
            whereClause += ' AND date <= ?';
            params.push(end_date);
        }

        // Fetch stored daily profit rows for this period
        const dailyRows = dbManager.all(
            `SELECT date, total_revenue, total_cost_of_goods, gross_profit, net_profit,
                    total_orders, restaurant_revenue, retail_revenue
             FROM daily_profits
             WHERE ${whereClause}
             ORDER BY date DESC`,
            params
        ) || [];

        // Aggregate totals from stored rows
        let totalRevenue = 0, totalCost = 0, grossProfit = 0, netProfit = 0;
        let totalOrders = 0, restaurantRevenue = 0, retailRevenue = 0;

        dailyRows.forEach(row => {
            totalRevenue      += row.total_revenue        || 0;
            totalCost         += row.total_cost_of_goods  || 0;
            grossProfit       += row.gross_profit         || 0;
            netProfit         += row.net_profit           || 0;
            totalOrders       += row.total_orders         || 0;
            restaurantRevenue += row.restaurant_revenue   || 0;
            retailRevenue     += row.retail_revenue       || 0;
        });

        const totals = {
            total_revenue: totalRevenue,
            total_cost: totalCost,
            gross_profit: grossProfit,
            net_profit: netProfit,
            total_orders: totalOrders,
            restaurant_revenue: restaurantRevenue,
            retail_revenue: retailRevenue
        };

        res.json({
            success: true,
            data: {
                daily_profits: dailyRows,
                totals,
                period: { start_date, end_date }
            }
        });
    } catch (error) {
        console.error('P&L report error:', error);
        res.status(500).json({ success: false, error: 'Failed to generate P&L report' });
    }
});

// Get daily profits with date components
router.get('/profits/daily', (req, res) => {
    try {
        const { year, month, start_date, end_date } = req.query;

        let whereClause = '1=1';
        const params = [];

        if (year) {
            whereClause += " AND year = ?";
            params.push(year);
        }

        if (month) {
            whereClause += " AND month = ?";
            params.push(month);
        }

        if (start_date) {
            whereClause += " AND date >= ?";
            params.push(start_date);
        }

        if (end_date) {
            whereClause += " AND date <= ?";
            params.push(end_date);
        }

        const dailyProfits = dbManager.all(
            `SELECT * FROM daily_profits 
             WHERE ${whereClause}
             ORDER BY date DESC`,
            params
        );

        res.json({
            success: true,
            data: {
                daily_profits: dailyProfits,
                count: dailyProfits.length
            }
        });
    } catch (error) {
        console.error('Daily profits error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch daily profits' });
    }
});

// Get monthly profit summaries
router.get('/profits/monthly', (req, res) => {
    try {
        const { year } = req.query;

        let whereClause = '1=1';
        const params = [];

        if (year) {
            whereClause += " AND year = ?";
            params.push(year);
        }

        const monthlyProfits = dbManager.all(
            `SELECT * FROM monthly_profits 
             WHERE ${whereClause}
             ORDER BY year DESC, month DESC`,
            params
        );

        res.json({
            success: true,
            data: {
                monthly_profits: monthlyProfits,
                count: monthlyProfits.length
            }
        });
    } catch (error) {
        console.error('Monthly profits error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch monthly profits' });
    }
});

// Get yearly profit summaries
router.get('/profits/yearly', (req, res) => {
    try {
        const yearlyProfits = dbManager.all(
            `SELECT * FROM yearly_profits 
             ORDER BY year DESC`
        );

        res.json({
            success: true,
            data: {
                yearly_profits: yearlyProfits,
                count: yearlyProfits.length
            }
        });
    } catch (error) {
        console.error('Yearly profits error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch yearly profits' });
    }
});

// Get comprehensive profit dashboard (daily + monthly + yearly)
router.get('/profits/dashboard', (req, res) => {
    try {
        const { year, month } = req.query;

        // Get current year and month if not provided
        const currentYear = year || new Date().getFullYear();
        const currentMonth = month || (new Date().getMonth() + 1);

        // Fetch daily profits for current month
        const dailyProfits = dbManager.all(
            `SELECT * FROM daily_profits 
             WHERE year = ? AND month = ?
             ORDER BY date DESC`,
            [currentYear, currentMonth]
        );

        // Fetch monthly profits for current year
        const monthlyProfits = dbManager.all(
            `SELECT * FROM monthly_profits 
             WHERE year = ?
             ORDER BY month DESC`,
            [currentYear]
        );

        // Fetch all yearly profits
        const yearlyProfits = dbManager.all(
            `SELECT * FROM yearly_profits 
             ORDER BY year DESC`
        );

        // Calculate current month totals
        const monthTotals = dailyProfits.reduce((acc, day) => {
            acc.total_revenue += day.total_revenue || 0;
            acc.total_cost += day.total_cost_of_goods || 0;
            acc.gross_profit += day.gross_profit || 0;
            acc.net_profit += day.net_profit || 0;
            acc.total_orders += day.total_orders || 0;
            return acc;
        }, {
            total_revenue: 0,
            total_cost: 0,
            gross_profit: 0,
            net_profit: 0,
            total_orders: 0
        });

        // Calculate current year totals
        const yearTotals = monthlyProfits.reduce((acc, month) => {
            acc.total_revenue += month.total_revenue || 0;
            acc.total_cost += month.total_cost_of_goods || 0;
            acc.gross_profit += month.gross_profit || 0;
            acc.net_profit += month.net_profit || 0;
            acc.total_orders += month.total_orders || 0;
            return acc;
        }, {
            total_revenue: 0,
            total_cost: 0,
            gross_profit: 0,
            net_profit: 0,
            total_orders: 0
        });

        res.json({
            success: true,
            data: {
                current_month: {
                    year: currentYear,
                    month: currentMonth,
                    profits: dailyProfits,
                    totals: monthTotals
                },
                current_year: {
                    year: currentYear,
                    monthly_summary: monthlyProfits,
                    totals: yearTotals
                },
                all_years: yearlyProfits
            }
        });
    } catch (error) {
        console.error('Profit dashboard error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch profit dashboard' });
    }
});

// Generate sales report
router.get('/sales', (req, res) => {
    try {
        const { start_date, end_date, type } = req.query;

        // Build WHERE conditions with proper DATE() filtering so
        // YYYY-MM-DD ranges from the UI match whole days correctly.
        const conditions = ["o.status = 'completed'"];
        const params = [];

        if (start_date) {
            conditions.push("DATE(o.created_at) >= ?");
            params.push(start_date);
        }

        if (end_date) {
            conditions.push("DATE(o.created_at) <= ?");
            params.push(end_date);
        }

        if (type) {
            conditions.push("o.type = ?");
            params.push(type);
        }

        const whereClause = `WHERE ${conditions.join(' AND ')}`;

        // Overall sales summary
        const summary = dbManager.get(
            `SELECT 
        COUNT(*) as total_orders,
        SUM(subtotal) as total_subtotal,
        SUM(tax) as total_tax,
        SUM(total) as total_sales,
        SUM(CASE WHEN type = 'restaurant' THEN total ELSE 0 END) as restaurant_sales,
        SUM(CASE WHEN type = 'retail' THEN total ELSE 0 END) as retail_sales
       FROM orders o
       ${whereClause}`,
            params
        );

        // Calculate total profit
        const profitSummary = dbManager.get(
            `SELECT 
        SUM(oi.quantity * (oi.unit_price - p.cost)) as total_profit
       FROM orders o
       JOIN order_items oi ON o.id = oi.order_id
       JOIN products p ON oi.product_id = p.id
       ${whereClause}`,
            params
        );

        if (summary) {
            summary.total_profit = profitSummary ? profitSummary.total_profit : 0;
        }

        // Payment breakdown
        const paymentBreakdown = dbManager.all(
            `SELECT 
        p.method,
        COUNT(*) as count,
        SUM(p.amount) as total
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       ${whereClause}
       GROUP BY p.method`,
            params
        );

        // Top products
        const topProducts = dbManager.all(
            `SELECT 
        p.name as product_name,
        p.category,
        SUM(oi.quantity) as quantity_sold,
        SUM(oi.subtotal) as revenue
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       JOIN orders o ON oi.order_id = o.id
       ${whereClause}
       GROUP BY oi.product_id
       ORDER BY revenue DESC
       LIMIT 10`,
            params
        );

        // Daily breakdown
        const dailySales = dbManager.all(
            `SELECT 
        DATE(o.created_at) as date,
        COUNT(*) as orders,
        SUM(o.total) as sales
       FROM orders o
       ${whereClause}
       GROUP BY DATE(o.created_at)
       ORDER BY date DESC`,
            params
        );

        const dailyProfits = dbManager.all(
            `SELECT 
        DATE(o.created_at) as date,
        SUM(oi.quantity * (oi.unit_price - p.cost)) as profit
       FROM orders o
       JOIN order_items oi ON o.id = oi.order_id
       JOIN products p ON oi.product_id = p.id
       ${whereClause}
       GROUP BY DATE(o.created_at)`,
            params
        );

        // Merge sales and profits
        const dailyBreakdown = dailySales.map(day => {
            const profitDay = dailyProfits.find(p => p.date === day.date);
            return {
                ...day,
                profit: profitDay ? profitDay.profit : 0
            };
        });

        // Get bills paid — count distinct completed orders and sum their totals
        // (using o.total instead of p.amount avoids double-counting split-payment bills)
        const billsPaid = dbManager.get(
            `SELECT 
        COUNT(DISTINCT o.id) as total_bills,
        SUM(o.total) as total_bills_paid
       FROM orders o
       ${whereClause}`,
            params
        );

        // Get bills paid by payment method
        const billsByMethod = dbManager.all(
            `SELECT 
        p.method,
        COUNT(*) as count,
        SUM(p.amount) as amount
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       ${whereClause}
       GROUP BY p.method`,
            params
        );

        res.json({
            success: true,
            data: {
                summary,
                payment_breakdown: paymentBreakdown,
                top_products: topProducts,
                daily_breakdown: dailyBreakdown,
                bills_paid: billsPaid || { total_bills: 0, total_bills_paid: 0 },
                bills_by_method: billsByMethod || []
            }
        });
    } catch (error) {
        console.error('Sales report error:', error);
        res.status(500).json({ success: false, error: 'Failed to generate sales report' });
    }
});

// Generate inventory report
router.get('/inventory', (req, res) => {
    try {
        // Overall inventory value
        const summary = dbManager.get(
            `SELECT 
        COUNT(*) as total_products,
        SUM(stock_quantity * cost) as total_cost_value,
        SUM(stock_quantity * price) as total_retail_value
       FROM products`
        );

        // Low stock items
        const lowStockItems = dbManager.all(
            `SELECT 
        id, name, sku, category, stock_quantity, reorder_level, unit
       FROM products
       WHERE stock_quantity <= reorder_level
       ORDER BY stock_quantity ASC`
        );

        // Stock by category
        const categoryBreakdown = dbManager.all(
            `SELECT 
        category,
        COUNT(*) as product_count,
        SUM(stock_quantity) as total_quantity,
        SUM(stock_quantity * cost) as total_value
       FROM products
       GROUP BY category
       ORDER BY total_value DESC`
        );

        // Recent stock movements
        const recentMovements = dbManager.all(
            `SELECT 
        it.created_at,
        p.name as product_name,
        it.type,
        it.quantity,
        it.reason,
        u.full_name as user_name
       FROM inventory_transactions it
       JOIN products p ON it.product_id = p.id
       JOIN users u ON it.user_id = u.id
       ORDER BY it.created_at DESC
       LIMIT 50`
        );

        res.json({
            success: true,
            data: {
                summary,
                low_stock_items: lowStockItems,
                category_breakdown: categoryBreakdown,
                recent_movements: recentMovements
            }
        });
    } catch (error) {
        console.error('Inventory report error:', error);
        res.status(500).json({ success: false, error: 'Failed to generate inventory report' });
    }
});

// Generate tax report
router.get('/tax', (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let whereClause = "WHERE o.status = 'completed'";
        const params = [];

        if (start_date) {
            whereClause += " AND o.created_at >= ?";
            params.push(start_date);
        }

        if (end_date) {
            whereClause += " AND o.created_at <= ?";
            params.push(end_date);
        }

        const taxSummary = dbManager.get(
            `SELECT 
        COUNT(*) as total_transactions,
        SUM(subtotal) as total_subtotal,
        SUM(tax) as total_tax,
        SUM(total) as total_with_tax
       FROM orders o
       ${whereClause}`,
            params
        );

        // Tax by type
        const taxByType = dbManager.all(
            `SELECT 
        type,
        COUNT(*) as transactions,
        SUM(subtotal) as subtotal,
        SUM(tax) as tax,
        SUM(total) as total
       FROM orders o
       ${whereClause}
       GROUP BY type`,
            params
        );

        res.json({
            success: true,
            data: {
                summary: taxSummary,
                breakdown: taxByType
            }
        });
    } catch (error) {
        console.error('Tax report error:', error);
        res.status(500).json({ success: false, error: 'Failed to generate tax report' });
    }
});

// Export report as CSV
router.get('/export/:type', (req, res) => {
    try {
        const { type } = req.params;
        const { start_date, end_date } = req.query;

        let data = [];
        let filename = '';

        if (type === 'sales') {
            let whereClause = "WHERE o.status = 'completed'";
            const params = [];

            if (start_date) {
                whereClause += " AND o.created_at >= ?";
                params.push(start_date);
            }

            if (end_date) {
                whereClause += " AND o.created_at <= ?";
                params.push(end_date);
            }

            data = dbManager.all(
                `SELECT 
          o.order_number,
          o.type,
          o.created_at,
          o.subtotal,
          o.tax,
          o.total,
          p.method as payment_method,
          u.full_name as cashier
         FROM orders o
         LEFT JOIN payments p ON o.id = p.order_id
         JOIN users u ON o.user_id = u.id
         ${whereClause}
         ORDER BY o.created_at DESC`,
                params
            );

            filename = `sales_report_${Date.now()}.csv`;
        } else if (type === 'inventory') {
            data = dbManager.all(
                `SELECT 
          name, sku, barcode, category, price, cost, 
          stock_quantity, unit, reorder_level
         FROM products
         ORDER BY name`
            );

            filename = `inventory_report_${Date.now()}.csv`;
        }

        if (data.length === 0) {
            return res.status(404).json({ success: false, error: 'No data to export' });
        }

        // Convert to CSV
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row =>
            Object.values(row).map(val =>
                typeof val === 'string' && val.includes(',') ? `"${val}"` : val
            ).join(',')
        );

        const csv = [headers, ...rows].join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
    } catch (error) {
        console.error('Export report error:', error);
        res.status(500).json({ success: false, error: 'Failed to export report' });
    }
});

// ── Graph download endpoint ──────────────────────────────────────────────────
// GET /reports/graph/:type?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
// type = 'bar' or 'line'
// Queries daily sales from SQLite, spawns Python to render a chart, returns PNG.
router.get('/graph/:type', (req, res) => {
    try {
        const { type } = req.params;          // 'bar' | 'line'
        const { start_date, end_date } = req.query;

        if (!['bar', 'line'].includes(type)) {
            return res.status(400).json({ success: false, error: 'type must be bar or line' });
        }

        // Build WHERE filter against the stored daily_profits table
        // (same source of truth as the P&L dashboard and /pnl endpoint)
        let dpWhere = '1=1';
        const params = [];
        if (start_date) { dpWhere += ' AND date >= ?'; params.push(start_date); }
        if (end_date)   { dpWhere += ' AND date <= ?'; params.push(end_date); }

        // Query from stored daily_profits — ensures graph numbers match the dashboard
        const dailySales = dbManager.all(
            `SELECT
               date,
               total_orders                                        AS orders,
               total_revenue                                       AS sales,
               net_profit                                          AS profit,
               restaurant_revenue,
               retail_revenue
             FROM daily_profits
             WHERE ${dpWhere}
             ORDER BY date DESC`,
            params
        );


        if (!dailySales || dailySales.length === 0) {
            return res.status(404).json({ success: false, error: 'No sales data for the selected period' });
        }

        const payload = JSON.stringify({
            daily_data: dailySales,
            start_date: start_date || '',
            end_date: end_date || ''
        });

        // Spawn Python script
        const scriptPath = path.join(__dirname, '..', 'scripts', 'generate_graph.py');
        const py = spawn('python', [scriptPath, type]);

        const chunks = [];
        py.stdout.on('data', (chunk) => chunks.push(chunk));

        let pyError = '';
        py.stderr.on('data', (d) => { pyError += d.toString(); });

        py.on('close', (code) => {
            if (code !== 0 || chunks.length === 0) {
                console.error('Python graph error:', pyError);
                return res.status(500).json({ success: false, error: 'Graph generation failed: ' + pyError });
            }
            const pngBuffer = Buffer.concat(chunks);
            const label = start_date && end_date ? `${start_date}_to_${end_date}` : 'all_time';
            const filename = `sales_${type}_graph_${label}.png`;
            res.setHeader('Content-Type', 'image/png');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(pngBuffer);
        });

        py.on('error', (err) => {
            console.error('Failed to start Python:', err);
            res.status(500).json({ success: false, error: 'Python not found. Install Python 3 and matplotlib.' });
        });

        // Write JSON data to Python stdin and close it
        py.stdin.write(payload);
        py.stdin.end();

    } catch (error) {
        console.error('Graph endpoint error:', error);
        res.status(500).json({ success: false, error: 'Failed to generate graph' });
    }
});

// Reset (wipe) all stored profit data — daily, monthly and yearly
router.delete('/profits/reset', (req, res) => {
    try {
        // Only admins and managers are allowed to reset profit data
        if (!req.user || !['admin', 'manager'].includes(req.user.role?.toLowerCase())) {
            return res.status(403).json({ success: false, error: 'Access denied. Only admins and managers can reset profit data.' });
        }

        dbManager.run('DELETE FROM daily_profits');
        dbManager.run('DELETE FROM monthly_profits');
        dbManager.run('DELETE FROM yearly_profits');

        console.log(`[Profit Reset] All profit data wiped by user: ${req.user.username || req.user.id} at ${new Date().toISOString()}`);

        res.json({
            success: true,
            message: 'Profit board has been reset. All daily, monthly and yearly profit records have been deleted.'
        });
    } catch (error) {
        console.error('Profit reset error:', error);
        res.status(500).json({ success: false, error: 'Failed to reset profit data' });
    }
});

module.exports = router;

