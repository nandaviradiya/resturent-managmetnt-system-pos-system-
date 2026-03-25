// Test script for Daily P&L Tracking Feature
const fetch = require('node-fetch');

const API_URL = 'http://localhost:3001/api';

async function testDailyPnL() {
    console.log('🧪 Testing Daily P&L Tracking Feature\n');

    try {
        // Login to get token
        console.log('1. Logging in...');
        const loginResponse = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: 'admin',
                password: 'admin123'
            })
        });

        const loginData = await loginResponse.json();
        
        if (!loginData.success) {
            console.error('❌ Login failed:', loginData.error);
            return;
        }

        const token = loginData.token;
        console.log('✅ Logged in successfully\n');

        // Test 1: Recalculate today's profit
        console.log('2. Recalculating today\'s profit...');
        const recalcResponse = await fetch(`${API_URL}/reports/recalculate-today`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const recalcData = await recalcResponse.json();
        
        if (recalcData.success) {
            if (recalcData.data) {
                console.log('✅ Today\'s profit calculated:');
                console.log(`   Date: ${recalcData.data.date}`);
                console.log(`   Revenue: $${(recalcData.data.total_revenue || 0).toFixed(2)}`);
                console.log(`   COGS: $${(recalcData.data.total_cost_of_goods || 0).toFixed(2)}`);
                console.log(`   Gross Profit: $${(recalcData.data.gross_profit || 0).toFixed(2)}`);
                console.log(`   Net Profit: $${(recalcData.data.net_profit || 0).toFixed(2)}`);
                console.log(`   Orders: ${recalcData.data.total_orders}`);
            } else {
                console.log('ℹ️  No completed orders today');
            }
        } else {
            console.error('❌ Failed to recalculate:', recalcData.error);
        }

        console.log();

        // Test 2: Get P&L for current month
        console.log('3. Getting P&L for current month...');
        const today = new Date();
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
        const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
        
        const pnlResponse = await fetch(
            `${API_URL}/reports/pnl?start_date=${monthStart}&end_date=${monthEnd}`,
            {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        const pnlData = await pnlResponse.json();
        
        if (pnlData.success) {
            console.log('✅ P&L report generated');
            console.log(`\n📊 Period: ${monthStart} to ${monthEnd}`);
            
            if (pnlData.data.totals) {
                console.log('\n💰 Summary Totals:');
                console.log(`   Total Revenue:     $${(pnlData.data.totals.total_revenue || 0).toFixed(2)}`);
                console.log(`   Cost of Goods:     $${(pnlData.data.totals.total_cost || 0).toFixed(2)}`);
                console.log(`   Gross Profit:      $${(pnlData.data.totals.gross_profit || 0).toFixed(2)}`);
                console.log(`   Net Profit:        $${(pnlData.data.totals.net_profit || 0).toFixed(2)}`);
                console.log(`   Total Orders:      ${pnlData.data.totals.total_orders}`);
                
                if (pnlData.data.totals.total_revenue > 0) {
                    const margin = ((pnlData.data.totals.net_profit / pnlData.data.totals.total_revenue) * 100);
                    console.log(`   Profit Margin:     ${margin.toFixed(2)}%`);
                }
                
                console.log('\n📈 Revenue Breakdown:');
                console.log(`   🍽️ Restaurant: $${(pnlData.data.totals.restaurant_revenue || 0).toFixed(2)}`);
                console.log(`   🛍️ Retail:      $${(pnlData.data.totals.retail_revenue || 0).toFixed(2)}`);
            }
            
            if (pnlData.data.daily_profits && pnlData.data.daily_profits.length > 0) {
                console.log(`\n📅 Daily Breakdown (${pnlData.data.daily_profits.length} days):`);
                console.log('   Date       | Revenue    | COGS       | Gross      | Orders | Margin');
                console.log('   ' + '—'.repeat(75));
                
                pnlData.data.daily_profits.slice(0, 7).forEach(day => {
                    const margin = ((day.gross_profit / (day.total_revenue || 1)) * 100);
                    console.log(
                        `   ${day.date} | ` +
                        `$${(day.total_revenue || 0).toFixed(2).padStart(9)} | ` +
                        `$${(day.total_cost_of_goods || 0).toFixed(2).padStart(9)} | ` +
                        `$${(day.gross_profit || 0).toFixed(2).padStart(9)} | ` +
                        `${String(day.total_orders).padStart(6)} | ` +
                        `${margin.toFixed(1).padStart(5)}%`
                    );
                });
                
                if (pnlData.data.daily_profits.length > 7) {
                    console.log(`   ... and ${pnlData.data.daily_profits.length - 7} more days`);
                }
            }
            
            // Key metrics
            if (pnlData.data.daily_profits && pnlData.data.daily_profits.length > 0) {
                console.log('\n📊 Key Metrics:');
                console.log(`   Average Daily Revenue:  $${(pnlData.data.totals.total_revenue / pnlData.data.daily_profits.length).toFixed(2)}`);
                console.log(`   Average Daily Profit:   $${(pnlData.data.totals.net_profit / pnlData.data.daily_profits.length).toFixed(2)}`);
                console.log(`   Average Order Value:    $${(pnlData.data.totals.total_revenue / (pnlData.data.totals.total_orders || 1)).toFixed(2)}`);
            }
        } else {
            console.error('❌ Failed to get P&L report:', pnlData.error);
        }

        console.log();

        // Test 3: Get P&L for last 30 days
        console.log('4. Getting P&L for last 30 days...');
        const endDate = today.toISOString().split('T')[0];
        const startDate = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const last30Response = await fetch(
            `${API_URL}/reports/pnl?start_date=${startDate}&end_date=${endDate}`,
            {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        const last30Data = await last30Response.json();
        
        if (last30Data.success) {
            console.log('✅ 30-day P&L report generated');
            console.log(`\n📅 Period: ${startDate} to ${endDate}`);
            
            if (last30Data.data.totals) {
                console.log('\n💰 30-Day Summary:');
                console.log(`   Total Revenue:     $${(last30Data.data.totals.total_revenue || 0).toFixed(2)}`);
                console.log(`   Net Profit:        $${(last30Data.data.totals.net_profit || 0).toFixed(2)}`);
                console.log(`   Total Orders:      ${last30Data.data.totals.total_orders}`);
                
                if (last30Data.data.totals.total_revenue > 0) {
                    const margin = ((last30Data.data.totals.net_profit / last30Data.data.totals.total_revenue) * 100);
                    console.log(`   Profit Margin:     ${margin.toFixed(2)}%`);
                }
            }
        }

        console.log('\n✅ All P&L tests completed!\n');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Make sure the backend server is running on http://localhost:3001');
    }
}

// Run the test
testDailyPnL();
