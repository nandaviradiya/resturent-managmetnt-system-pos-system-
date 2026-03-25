# 🚀 Quick Setup Guide - Daily P&L Tracking

## Step-by-Step Installation

### 1. Run Database Migration

First, you need to create the `daily_profits` table in your database:

```bash
cd "d:\react projects\resturant\pos-system\local-backend\db\migrations"
node run-migration.js
```

**Expected Output:**
```
🔄 Running Daily Profits Table Migration...

✅ Migration completed successfully!
📊 Added daily_profits table for P&L tracking

✓ daily_profits table created with 0 records
```

### 2. Start the Backend Server

If not already running:

```bash
cd "d:\react projects\resturant\pos-system\local-backend"
npm start
```

The server should start on `http://localhost:3001`

### 3. Start the Frontend (if not running)

```bash
cd "d:\react projects\resturant\pos-system\frontend"
npm run dev
```

### 4. Test the Feature

Run the test script to verify everything works:

```bash
cd "d:\react projects\resturant\pos-system"
node test-daily-pnl.js
```

This will:
- Login to the system
- Recalculate today's profit
- Generate P&L reports for current month and last 30 days
- Display all calculated metrics

### 5. View in Browser

1. Open your browser and go to `http://localhost:5173` (or your frontend URL)
2. Login with:
   - Username: `admin`
   - Password: `admin123`
3. Navigate to **Reports** from the dashboard
4. Select **Sales Report**
5. Choose a date range (e.g., "This Month")
6. Click **Generate Report**
7. Scroll down to see the **💰 Profit & Loss Statement** section

## What Gets Tracked

### Automatically Calculated:
- ✅ Total Revenue (from completed orders)
- ✅ Cost of Goods Sold (based on product costs)
- ✅ Gross Profit (Revenue - COGS)
- ✅ Net Profit (same as gross profit currently)
- ✅ Total Orders count
- ✅ Restaurant vs Retail revenue split
- ✅ Payment method breakdown

### When Data is Calculated:
- Every time you generate a Sales Report
- On-demand when you click "Recalculate Today"
- Historical data can be regenerated anytime

## Permissions

Who can see P&L data:
- ✅ Admin - Full access
- ✅ Manager - Full access
- ✅ Cashier - Full access
- ❌ Waiter - No access (and other roles)

## Key Features

### 1. Summary Cards
Quick view of:
- Total Revenue
- COGS
- Gross Profit
- Net Profit

### 2. Profit Margin Banner
Shows:
- Profit margin percentage
- Total orders
- Average order value

### 3. Daily Breakdown Table
Detailed view with:
- Date-wise profits
- Revenue, COGS, Gross Profit
- Order counts
- Profit margins (color-coded)

### 4. Revenue Analysis
Visual breakdown of:
- Restaurant revenue
- Retail revenue
- Percentage split

### 5. Key Metrics
Important KPIs:
- Average Daily Revenue
- Average Daily Profit
- Average Order Value
- Days in period

## Testing Scenarios

### Test 1: Single Day P&L
1. Go to Reports
2. Select "Today" from Quick Filter
3. Generate Report
4. Check P&L section

### Test 2: Monthly P&L
1. Go to Reports
2. Select "This Month" from Quick Filter
3. Generate Report
4. Review monthly totals and daily breakdown

### Test 3: Custom Range
1. Go to Reports
2. Manually select start and end dates
3. Generate Report
4. Compare with other periods

## Troubleshooting

### Issue: No P&L data showing
**Solution:**
- Ensure you're logged in as admin/manager/cashier
- Check that completed orders exist
- Verify products have cost values set

### Issue: Migration failed
**Solution:**
```bash
# Check if SQLite is installed
npm list sqlite3

# If not installed, install it
npm install sqlite3

# Try migration again
node run-migration.js
```

### Issue: Profits are zero or negative
**Solution:**
- Check product costs in inventory
- Verify products have both price and cost fields
- Ensure orders are marked as "completed"

### Issue: Permission denied
**Solution:**
- Logout and login again with proper credentials
- Verify user role in the system
- Check authentication token is valid

## Data Storage

All P&L data is stored in the `daily_profits` table:
- One record per day
- Automatically updated when reports generated
- Historical data preserved indefinitely
- Can be exported via CSV

## Next Steps

After setup:
1. ✅ Generate your first P&L report
2. ✅ Review daily profit trends
3. ✅ Analyze restaurant vs retail performance
4. ✅ Share insights with your team
5. ✅ Use data for business decisions

## Support

For detailed documentation, see:
- `DAILY_PNL_FEATURE.md` - Complete feature documentation
- `docs/API.md` - API reference
- `README.md` - General system documentation

---

**Ready to track your profits! 🎉**
