const db = require('./local-backend/db/database');

async function checkDailyProfits() {
    try {
        await db.initialize();
        
        console.log('🔍 Checking Daily Profits Calculation\n');
        
        // Check 1: Get today's payments
        const today = new Date().toISOString().split('T')[0];
        console.log(`Today's date: ${today}\n`);
        
        const payments = db.all(
            `SELECT p.id, p.order_id, p.method, p.amount, p.created_at,
                    o.type, o.total as order_total, o.status
             FROM payments p
             JOIN orders o ON p.order_id = o.id
             WHERE o.status = 'completed'
             AND DATE(p.created_at) = ?`,
            [today]
        );
        
        console.log('📊 Payments Found:', payments ? payments.length : 0);
        if (payments && payments.length > 0) {
            console.table(payments);
            
            const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
            console.log(`\n💰 Total Revenue from payments: ₹${totalRevenue.toFixed(2)}`);
        } else {
            console.log('⚠️  No payments found for today');
        }
        
        // Check 2: Get all completed orders today
        const orders = db.all(
            `SELECT * FROM orders 
             WHERE status = 'completed' 
             AND DATE(created_at) = ?`,
            [today]
        );
        
        console.log('\n📦 Completed Orders:', orders ? orders.length : 0);
        if (orders && orders.length > 0) {
            console.table(orders.map(o => ({
                id: o.id,
                order_number: o.order_number,
                total: o.total,
                status: o.status
            })));
        }
        
        // Check 3: Check daily_profits table
        const dailyProfit = db.get(
            `SELECT * FROM daily_profits WHERE date = ?`,
            [today]
        );
        
        console.log('\n💵 Daily Profit Record:');
        if (dailyProfit) {
            console.log({
                date: dailyProfit.date,
                total_revenue: dailyProfit.total_revenue,
                total_cost: dailyProfit.total_cost_of_goods,
                gross_profit: dailyProfit.gross_profit,
                net_profit: dailyProfit.net_profit,
                total_orders: dailyProfit.total_orders,
                total_transactions: dailyProfit.total_transactions
            });
        } else {
            console.log('❌ No daily profit record found for today');
        }
        
        // Check 4: Try calculating manually
        console.log('\n🧮 Manual Calculation Test:');
        if (payments && payments.length > 0) {
            let revenue = 0;
            let cost = 0;
            const processedOrders = new Set();
            
            payments.forEach(p => {
                revenue += p.amount || 0;
                
                if (!processedOrders.has(p.order_id)) {
                    processedOrders.add(p.order_id);
                    
                    const items = db.all(
                        `SELECT oi.quantity, oi.unit_price, pr.cost 
                         FROM order_items oi 
                         JOIN products pr ON oi.product_id = pr.id 
                         WHERE oi.order_id = ?`,
                        [p.order_id]
                    );
                    
                    if (items) {
                        items.forEach(item => {
                            cost += (item.cost || 0) * item.quantity;
                        });
                    }
                }
            });
            
            console.log(`  Revenue: ₹${revenue.toFixed(2)}`);
            console.log(`  Cost: ₹${cost.toFixed(2)}`);
            console.log(`  Profit: ₹${(revenue - cost).toFixed(2)}`);
            console.log(`  Orders: ${processedOrders.size}`);
            console.log(`  Transactions: ${payments.length}`);
        }
        
        db.close();
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkDailyProfits();
