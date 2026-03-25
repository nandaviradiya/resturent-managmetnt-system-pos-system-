const axios = require('axios');

async function checkReports() {
    try {
        // 1. Login as admin
        console.log('Logging in as admin...');
        const loginRes = await axios.post('http://localhost:3001/api/auth/login', {
            username: 'admin',
            password: 'admin123'
        });

        if (!loginRes.data.success) {
            console.error('Login failed');
            return;
        }

        const token = loginRes.data.data.token;
        console.log('Login successful. Token obtained.');

        // 2. Get Sales Report
        console.log('Fetching sales report...');
        const reportRes = await axios.get('http://localhost:3001/api/reports/sales', {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (reportRes.data.success) {
            const summary = reportRes.data.data.summary;
            console.log('Sales Summary:', JSON.stringify(summary, null, 2));
            
            if (summary.total_profit !== undefined) {
                console.log('✅ total_profit is present in summary');
            } else {
                console.log('❌ total_profit is MISSING in summary');
            }

            const dailyBreakdown = reportRes.data.data.daily_breakdown;
            if (dailyBreakdown.length > 0) {
                console.log('First day breakdown:', JSON.stringify(dailyBreakdown[0], null, 2));
                if (dailyBreakdown[0].profit !== undefined) {
                     console.log('✅ profit is present in daily breakdown');
                } else {
                     console.log('❌ profit is MISSING in daily breakdown');
                }
            } else {
                console.log('No daily breakdown data found (no orders?)');
            }

        } else {
            console.error('Failed to get report:', reportRes.data.error);
        }

    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
        }
    }
}

checkReports();
