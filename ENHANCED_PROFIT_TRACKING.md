# 💰 Enhanced Daily Profit Tracking System

## Overview

The POS System now includes a comprehensive profit tracking system that automatically calculates and stores daily, monthly, and yearly profits in the database. This system provides complete financial visibility for cashier, manager, and admin roles.

## ✨ Features

### 🗄️ Database Storage
- **Daily Profits Table**: Stores detailed profit calculations for each day with date components (day, month, year)
- **Monthly Profits Table**: Aggregated monthly summaries calculated from daily data
- **Yearly Profits Table**: Aggregated yearly summaries with best month tracking

### 📊 Automatic Calculations

Profits are automatically calculated and stored when:
- Sales reports are generated
- Payments are processed
- Manual recalculation is triggered

### 🎯 What Gets Tracked

#### Daily Level
- Total Revenue
- Cost of Goods Sold (COGS)
- Gross Profit
- Net Profit
- Total Orders
- Average Order Value
- Restaurant vs Retail Revenue Split
- Payment Method Breakdown
- Date Components (Day, Month, Year, Day of Week)

#### Monthly Level
- All daily metrics aggregated
- Days Active count
- Average Daily Revenue
- Average Daily Profit
- Payment breakdown aggregation

#### Yearly Level
- All monthly metrics aggregated
- Months Active count
- Average Monthly Revenue
- Average Monthly Profit
- Best Performing Month tracking
- Best Month Profit amount

## 🚀 Installation & Setup

### Step 1: Run Migration

Execute the database migration to create the new tables:

```bash
node local-backend/db/migrations/run-simple-migration.js
```

Expected output:
```
🚀 Starting Enhanced Profit Tracking Migration...

✅ Database initialized successfully
✅ Database initialized

📝 Executing migration SQL...

✅ Migration SQL executed successfully

🔍 Verifying tables...

✅ daily_profits table verified (0 records)
✅ monthly_profits table verified (0 records)
✅ yearly_profits table verified (0 records)

✨ Migration completed successfully!
```

### Step 2: Restart Backend Server

Restart your backend server to use the updated database schema:

```bash
cd local-backend
npm start
```

### Step 3: Generate First Report

Generate a sales report to populate profit data:

1. Navigate to Reports page
2. Select date range
3. Click "Generate Report"
4. System automatically calculates and stores profits

## 📱 User Interface

### Profit Dashboard Access

**Accessible to:** Admin, Manager, Cashier roles

**Navigation:**
1. Login to POS System
2. Go to Main Dashboard
3. Click "💰 Profit Dashboard" module
4. View comprehensive profit analytics

### Dashboard Views

#### 1. Overview Cards
- **This Month**: Current month revenue, profit, orders
- **This Year**: Current year totals
- **All Time**: Lifetime totals

#### 2. Daily Profits Table
- Date-wise breakdown
- Revenue, COGS, Gross Profit, Net Profit
- Order counts
- Profit margin percentage (color-coded)

#### 3. Monthly Performance
- Grid view of all months
- Revenue and profit per month
- Margin indicators
- Quick performance scan

#### 4. Yearly Summary
- Year-over-year comparison
- Best month highlights
- Annual totals
- Average margins

## 🔧 API Endpoints

### Get Daily Profits
```
GET /reports/profits/daily?year=2026&month=3
```

Returns daily profits with date components for filtering.

### Get Monthly Profits
```
GET /reports/profits/monthly?year=2026
```

Returns aggregated monthly summaries for specified year.

### Get Yearly Profits
```
GET /reports/profits/yearly
```

Returns all yearly profit summaries.

### Get Comprehensive Dashboard
```
GET /reports/profits/dashboard?year=2026&month=3
```

Returns complete dashboard data including:
- Current month daily profits
- Current year monthly summaries
- All yearly summaries
- Calculated totals

## 📈 How It Works

### Profit Calculation Flow

1. **Order Completion**
   - Customer pays order
   - Order marked as "completed"
   - Payment recorded

2. **Daily Calculation**
   ```javascript
   For each completed order on date:
     - Add order.total to revenue
     - Calculate item costs: quantity × product.cost
     - Subtract costs from revenue = gross profit
     - Store with date components (day, month, year)
   ```

3. **Monthly Aggregation**
   ```javascript
   For each day in month:
     - Sum all revenues
     - Sum all costs
     - Sum all profits
     - Calculate averages
     - Store monthly summary
   ```

4. **Yearly Aggregation**
   ```javascript
   For each month in year:
     - Aggregate all metrics
     - Track best performing month
     - Calculate yearly averages
     - Store yearly summary
   ```

### Database Structure

#### daily_profits Table
```sql
CREATE TABLE daily_profits (
    id TEXT PRIMARY KEY,
    date TEXT UNIQUE NOT NULL,
    day INTEGER NOT NULL,           -- 1-31
    month INTEGER NOT NULL,         -- 1-12
    year INTEGER NOT NULL,          -- e.g., 2026
    day_of_week TEXT NOT NULL,      -- Monday, Tuesday, etc.
    
    total_revenue REAL DEFAULT 0,
    total_cost_of_goods REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    operating_expenses REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    
    total_orders INTEGER DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    average_order_value REAL DEFAULT 0,
    
    restaurant_revenue REAL DEFAULT 0,
    retail_revenue REAL DEFAULT 0,
    
    payment_breakdown TEXT,         -- JSON string
    
    created_at TEXT,
    updated_at TEXT
);
```

#### monthly_profits Table
```sql
CREATE TABLE monthly_profits (
    id TEXT PRIMARY KEY,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    month_name TEXT NOT NULL,       -- January, February, etc.
    
    total_revenue REAL DEFAULT 0,
    total_cost_of_goods REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    operating_expenses REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    
    total_orders INTEGER DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    average_order_value REAL DEFAULT 0,
    days_active INTEGER DEFAULT 0,  -- Number of days with data
    
    restaurant_revenue REAL DEFAULT 0,
    retail_revenue REAL DEFAULT 0,
    
    avg_daily_revenue REAL DEFAULT 0,
    avg_daily_profit REAL DEFAULT 0,
    
    payment_breakdown TEXT,
    
    created_at TEXT,
    updated_at TEXT,
    
    UNIQUE(month, year)
);
```

#### yearly_profits Table
```sql
CREATE TABLE yearly_profits (
    id TEXT PRIMARY KEY,
    year INTEGER NOT NULL UNIQUE,
    
    total_revenue REAL DEFAULT 0,
    total_cost_of_goods REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    operating_expenses REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    
    total_orders INTEGER DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    average_order_value REAL DEFAULT 0,
    months_active INTEGER DEFAULT 0,
    
    restaurant_revenue REAL DEFAULT 0,
    retail_revenue REAL DEFAULT 0,
    
    avg_monthly_revenue REAL DEFAULT 0,
    avg_monthly_profit REAL DEFAULT 0,
    
    best_month TEXT,                -- Month name with highest profit
    best_month_profit REAL DEFAULT 0,
    
    payment_breakdown TEXT,
    
    created_at TEXT,
    updated_at TEXT
);
```

## 🎨 Color Coding

The UI uses color coding for quick visual analysis:

### Profit Margins
- 🟢 **Green (50%+)**: Excellent margin
- 🟡 **Yellow (30-49%)**: Good margin
- 🔴 **Red (<30%)**: Low margin

### Financial Metrics
- 🔵 **Blue**: Revenue amounts
- 🔴 **Red**: Costs (COGS)
- 🟢 **Green**: Profit amounts

## 📊 Example Usage

### Scenario 1: Daily Performance Check
1. Open Profit Dashboard
2. Select current month and year
3. Review daily table
4. Identify best/worst performing days

### Scenario 2: Monthly Review
1. Navigate to Monthly view
2. Select year
3. Compare all months
4. Analyze trends and patterns

### Scenario 3: Yearly Analysis
1. View Yearly Summary cards
2. Compare year-over-year growth
3. Identify best performing months
4. Plan for future improvements

## 🔐 Role-Based Access

### Admin
- ✅ Full access to all profit data
- ✅ Can view all time periods
- ✅ Can access detailed breakdowns

### Manager
- ✅ Full access to all profit data
- ✅ Can view all time periods
- ✅ Can analyze team performance

### Cashier
- ✅ Can view daily profits
- ✅ Can see shift performance
- ✅ Can track personal impact

### Waiter
- ❌ No access to profit data

## 🛠️ Troubleshooting

### No Data Showing
**Problem**: Dashboard shows "No data available"

**Solutions**:
1. Ensure completed orders exist
2. Generate a sales report first
3. Check that products have cost values set
4. Verify orders have "completed" status

### Incorrect Profit Amounts
**Problem**: Profits don't match expectations

**Solutions**:
1. Verify all products have both price AND cost fields
2. Check that cost values are accurate
3. Review order items for correct quantities
4. Recalculate profits by generating sales report

### Migration Failed
**Problem**: Migration script errors

**Solutions**:
1. Ensure sqlite3 is installed: `npm install sqlite3`
2. Check database file exists: `local-backend/db/pos.db`
3. Verify file permissions
4. Re-run migration script

## 📝 Testing

### Test Complete Flow

1. **Login** as admin or manager
2. **Navigate** to Reports page
3. **Generate** sales report for today
4. **Go to** Profit Dashboard
5. **Verify** data appears correctly
6. **Check** daily, monthly, and yearly views
7. **Confirm** calculations are accurate

### Sample Test Script

```javascript
// Test API endpoint
fetch('http://localhost:5000/reports/profits/dashboard', {
    headers: { 'Authorization': 'Bearer YOUR_TOKEN' }
})
.then(res => res.json())
.then(data => console.log(data));
```

## 🎯 Benefits

### For Business Owners
- 📈 Real-time profit visibility
- 📊 Historical trend analysis
- 💡 Data-driven decision making
- 🎯 Performance tracking

### For Managers
- 👥 Team performance monitoring
- 📅 Period comparison
- 🏆 Goal tracking
- 📉 Problem identification

### For Cashiers
- 💼 Shift performance visibility
- 🎯 Daily target tracking
- 💰 Understanding business impact
- 📊 Personal motivation

## 🔄 Updates & Maintenance

### Daily Operations
- System automatically calculates profits
- No manual intervention required
- Data updates in real-time

### Monthly Reviews
- Access monthly summaries anytime
- Compare month-over-month performance
- Export data for external reporting

### Yearly Analysis
- Review annual performance
- Plan for next year
- Set realistic targets

## 📚 Additional Resources

- `DAILY_PNL_FEATURE.md` - Original P&L feature docs
- `PnL_SETUP_GUIDE.md` - Setup instructions
- `IMPLEMENTATION_SUMMARY.md` - Technical implementation details
- `SEPARATE_CASHIER_PNL_DASHBOARD.md` - Cashier dashboard guide

## 🆘 Support

For issues or questions:
1. Check troubleshooting section above
2. Review API documentation
3. Check backend logs for errors
4. Verify database integrity

---

**System Status**: ✅ Production Ready

**Last Updated**: March 13, 2026

**Version**: 2.0 - Enhanced with Monthly & Yearly Tracking
