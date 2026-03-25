// Test script for bills paid in P&L report
const fetch = require('node-fetch');

const API_URL = 'http://localhost:3001/api';

async function testBillsPaidReport() {
    console.log('🧪 Testing Bills Paid in P&L Report\n');

    try {
        // First, login to get token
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

        // Test 1: Get sales report without date filter
        console.log('2. Getting sales report (all time)...');
        const salesResponse = await fetch(`${API_URL}/reports/sales`, {
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const salesData = await salesResponse.json();
        
        if (salesData.success) {
            console.log('✅ Sales report generated');
            console.log('\n📊 Bills Paid Summary:');
            console.log(`   Total Bills: ${salesData.data.bills_paid?.total_bills || 0}`);
            console.log(`   Total Amount: $${(salesData.data.bills_paid?.total_bills_paid || 0).toFixed(2)}`);
            
            if (salesData.data.bills_by_method && salesData.data.bills_by_method.length > 0) {
                console.log('\n💳 Bills by Payment Method:');
                salesData.data.bills_by_method.forEach(bill => {
                    console.log(`   - ${bill.method}: ${bill.count} bills, $${(bill.amount || 0).toFixed(2)}`);
                });
            }
        } else {
            console.error('❌ Failed to get sales report:', salesData.error);
        }

        // Test 2: Get sales report with date range (last 30 days)
        console.log('\n3. Getting sales report (last 30 days)...');
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const dateRangeResponse = await fetch(
            `${API_URL}/reports/sales?start_date=${startDate}&end_date=${endDate}`,
            {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        const dateRangeData = await dateRangeResponse.json();
        
        if (dateRangeData.success) {
            console.log('✅ Date range report generated');
            console.log(`\n📅 Period: ${startDate} to ${endDate}`);
            console.log(`   Total Bills: ${dateRangeData.data.bills_paid?.total_bills || 0}`);
            console.log(`   Total Amount: $${(dateRangeData.data.bills_paid?.total_bills_paid || 0).toFixed(2)}`);
        }

        // Test 3: Get current month report
        console.log('\n4. Getting sales report (current month)...');
        const today = new Date();
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
        const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
        
        const monthResponse = await fetch(
            `${API_URL}/reports/sales?start_date=${monthStart}&end_date=${monthEnd}`,
            {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        const monthData = await monthResponse.json();
        
        if (monthData.success) {
            console.log('✅ Monthly report generated');
            console.log(`\n📅 Month: ${monthStart} to ${monthEnd}`);
            console.log(`   Total Bills: ${monthData.data.bills_paid?.total_bills || 0}`);
            console.log(`   Total Amount: $${(monthData.data.bills_paid?.total_bills_paid || 0).toFixed(2)}`);
            
            if (monthData.data.bills_by_method && monthData.data.bills_by_method.length > 0) {
                console.log('\n💳 Payment Method Breakdown:');
                monthData.data.bills_by_method.forEach(bill => {
                    const icon = bill.method === 'cash' ? '💵' : bill.method === 'card' ? '💳' : '📱';
                    console.log(`   ${icon} ${bill.method.toUpperCase()}: ${bill.count} bills, $${(bill.amount || 0).toFixed(2)}`);
                });
            }
        }

        console.log('\n✅ All tests completed!\n');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Make sure the backend server is running on http://localhost:3001');
    }
}

// Run the test
testBillsPaidReport();
