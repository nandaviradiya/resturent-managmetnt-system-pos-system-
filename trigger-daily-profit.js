const db = require('./local-backend/db/database');

async function calculateAndStoreDailyProfit(date) {
    try {
        await db.initialize();
        
        console.log(`🧮 Calculating daily profit for: ${date}\n`);
        
        // Get all payments for the date
        const payments = db.all(
            `SELECT p.id, p.order_id, p.method, p.amount, p.created_at,
                    o.type, o.total as order_total
             FROM payments p
             JOIN orders o ON p.order_id = o.id
             WHERE o.status = 'completed'
             AND DATE(p.created_at) = ?`,
            [date]
        );
        
        if (!payments || payments.length === 0) {
            console.log('⚠️ No payments found for this date');
            db.close();
            return;
        }
        
        console.log(`📊 Found ${payments.length} payments\n`);
        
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
                
                const items = db.all(
                    `SELECT oi.quantity, oi.unit_price, p.cost 
                     FROM order_items oi 
                     JOIN products p ON oi.product_id = p.id 
                     WHERE oi.order_id = ?`,
                    [payment.order_id]
                );
                
                if (items) {
                    items.forEach(item => {
                        totalCost += (item.cost || 0) * item.quantity;
                        console.log(`  Item cost: ${item.quantity} x ₹${item.cost} = ₹${(item.cost || 0) * item.quantity}`);
                    });
                }
            }
        });
        
        const grossProfit = totalRevenue - totalCost;
        const totalOrders = processedOrders.size;
        const totalTransactions = payments.length;
        const averageOrderValue = totalRevenue / totalOrders;
        
        const dateObj = new Date(date);
        const day = dateObj.getDate();
        const month = dateObj.getMonth() + 1;
        const year = dateObj.getFullYear();
        const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dateObj.getDay()];
        
        console.log('\n💰 Calculation Results:');
        console.log(`  Revenue: ₹${totalRevenue.toFixed(2)}`);
        console.log(`  Cost: ₹${totalCost.toFixed(2)}`);
        console.log(`  Gross Profit: ₹${grossProfit.toFixed(2)}`);
        console.log(`  Orders: ${totalOrders}`);
        console.log(`  Transactions: ${totalTransactions}`);
        console.log(`  Avg Order Value: ₹${averageOrderValue.toFixed(2)}`);
        
        // Store in database
        const { v4: uuidv4 } = require('uuid');
        const id = uuidv4();
        
        db.run(
            `INSERT OR REPLACE INTO daily_profits 
             (id, date, day, month, year, day_of_week,
              total_revenue, total_cost_of_goods, gross_profit, 
              operating_expenses, net_profit, total_orders, total_transactions,
              average_order_value, restaurant_revenue, retail_revenue, 
              payment_breakdown, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
            [
                id, date,
                day, month, year, dayOfWeek,
                totalRevenue, totalCost, grossProfit,
                0, grossProfit,
                totalOrders, totalTransactions,
                averageOrderValue,
                restaurantRevenue, retailRevenue,
                JSON.stringify(paymentMethods)
            ]
        );
        
        console.log('\n✅ Daily profit stored successfully!');
        
        // Verify
        const stored = db.get('SELECT * FROM daily_profits WHERE date = ?', [date]);
        if (stored) {
            console.log('\n📋 Stored Record:');
            console.log({
                date: stored.date,
                revenue: stored.total_revenue,
                cost: stored.total_cost_of_goods,
                profit: stored.gross_profit,
                orders: stored.total_orders
            });
        }
        
        db.close();
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

// Calculate for today
const today = new Date().toISOString().split('T')[0];
calculateAndStoreDailyProfit(today);
