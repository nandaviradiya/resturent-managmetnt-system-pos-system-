# Daily P&L Tracking Feature

## Overview
This feature implements comprehensive Profit & Loss (P&L) tracking that automatically calculates daily profits and stores them in the database for historical reporting. The system tracks revenue, costs, and profits for both restaurant and retail operations.

## What's New

### Database Changes
- **New Table**: `daily_profits` - Stores calculated profit data at the end of each day
- **Fields Tracked**:
  - Total Revenue
  - Cost of Goods Sold (COGS)
  - Gross Profit
  - Operating Expenses (ready for future expense tracking)
  - Net Profit
  - Total Orders
  - Restaurant vs Retail Revenue breakdown
  - Payment Method breakdown (stored as JSON)

### Backend Changes (`local-backend/routes/reports.js`)

#### New Helper Functions:
1. **`calculateDailyProfit(date)`**
   - Calculates complete P&L for a specific date
   - Aggregates all completed orders
   - Computes revenue, cost, and profit
   - Breaks down by payment method and business type

2. **`storeDailyProfit(date, profitData)`**
   - Stores or updates daily profit records
   - Uses INSERT OR REPLACE for idempotent updates

#### New Endpoints:
1. **`POST /api/reports/recalculate-today`**
   - Recalculates today's profit on-demand
   - Returns current day's P&L data

2. **`GET /api/reports/pnl?start_date=&end_date=`**
   - Retrieves P&L data for date range
   - Returns daily breakdown with totals
   - Supports filtering by start/end dates

#### Enhanced Sales Report:
- Automatically calculates and stores daily profits when generating reports
- Ensures data is always up-to-date

### Frontend Changes (`frontend/src/modules/reports/ReportsPage.jsx`)

#### New P&L Section (visible to Admin, Manager, Cashier):
1. **Summary Cards**:
   - Total Revenue
   - Cost of Goods Sold
   - Gross Profit
   - Net Profit

2. **Profit Margin Banner**:
   - Displays profit margin percentage
   - Shows total orders and average order value

3. **Daily P&L Breakdown Table**:
   - Date-wise profit details
   - Revenue, COGS, Gross Profit columns
   - Order count and profit margin %
   - Color-coded for profitability

4. **Revenue by Business Type**:
   - Visual breakdown of Restaurant vs Retail revenue
   - Progress bars showing percentage split
   - Helps identify which business drives more revenue

5. **Key Metrics Panel**:
   - Average Daily Revenue
   - Average Daily Profit
   - Average Order Value
   - Days in Period

## How to Use

### Step 1: Run Database Migration

```bash
cd local-backend/db/migrations
node run-migration.js
```

This creates the `daily_profits` table in your database.

### Step 2: Generate Reports

1. Login to the POS system
2. Navigate to Reports
3. Select "Sales Report"
4. Choose date range (e.g., "This Month", "Last Month", custom range)
5. Click "Generate Report"

The system will:
- Calculate daily profits for each day in the range
- Store the data in `daily_profits` table
- Display comprehensive P&L statement

### Step 3: View P&L Data

After generating the report, scroll down to see:
- 💰 Profit & Loss Statement section
- Summary cards with key financial metrics
- Daily breakdown table
- Revenue analysis charts
- Key performance metrics

## Permissions

P&L data is visible to:
- ✅ Admin
- ✅ Manager  
- ✅ Cashier
- ❌ Waiter (and other roles)

## Data Calculation

### Profit Formula:
```
Gross Profit = Total Revenue - Cost of Goods Sold
Net Profit = Gross Profit - Operating Expenses
(Operating expenses currently 0, can be added later)
```

### Revenue Sources:
- **Restaurant Revenue**: All table orders and food sales
- **Retail Revenue**: Product sales from retail checkout

### Cost Calculation:
- Based on product `cost` field in database
- Calculated per item: `quantity × unit_cost`
- Aggregated across all orders

## Example Output

```
💰 Profit & Loss Statement

[Summary Cards]
Total Revenue:     $5,432.50
COGS:             $2,156.80
Gross Profit:     $3,275.70
Net Profit:       $3,275.70

Profit Margin: 60.3%

Daily Breakdown:
Date        | Revenue  | COGS     | Gross    | Orders | Margin
2026-03-07  | $1,234.50| $456.70  | $777.80  | 45     | 63.0%
2026-03-06  | $987.60  | $398.20  | $589.40  | 32     | 59.7%
...

Revenue Split:
🍽️ Restaurant: $4,123.40 (75.9%)
🛍️ Retail:     $1,309.10 (24.1%)

Key Metrics:
- Avg Daily Revenue:  $775.36
- Avg Daily Profit:   $467.96
- Avg Order Value:    $35.21
- Days in Period:     7 days
```

## API Reference

### GET /reports/pnl

**Parameters:**
- `start_date` (optional): YYYY-MM-DD format
- `end_date` (optional): YYYY-MM-DD format

**Response:**
```json
{
  "success": true,
  "data": {
    "daily_profits": [
      {
        "id": "uuid",
        "date": "2026-03-07",
        "total_revenue": 1234.50,
        "total_cost_of_goods": 456.70,
        "gross_profit": 777.80,
        "operating_expenses": 0,
        "net_profit": 777.80,
        "total_orders": 45,
        "restaurant_revenue": 934.50,
        "retail_revenue": 300.00,
        "payment_breakdown": "{\"cash\":500,\"card\":600,\"upi\":134.50}"
      }
    ],
    "totals": {
      "total_revenue": 5432.50,
      "total_cost": 2156.80,
      "gross_profit": 3275.70,
      "net_profit": 3275.70,
      "total_orders": 156,
      "restaurant_revenue": 4123.40,
      "retail_revenue": 1309.10
    },
    "period": {
      "start_date": "2026-03-01",
      "end_date": "2026-03-07"
    }
  }
}
```

### POST /reports/recalculate-today

**Response:**
```json
{
  "success": true,
  "message": "Today's profit recalculated",
  "data": {
    "date": "2026-03-07",
    "total_revenue": 1234.50,
    "total_cost_of_goods": 456.70,
    "gross_profit": 777.80,
    ...
  }
}
```

## Automatic Updates

The system automatically:
1. ✅ Calculates daily profit when sales report is generated
2. ✅ Stores profit data for each date in range
3. ✅ Updates existing records (INSERT OR REPLACE)
4. ✅ Aggregates data from completed orders only

## Benefits

1. **Historical Tracking**: All daily profits stored permanently
2. **Trend Analysis**: Identify profitable days/months
3. **Business Insights**: Compare restaurant vs retail performance
4. **Financial Planning**: Data-driven decision making
5. **Audit Trail**: Complete record of financial performance
6. **Real-time Updates**: Auto-calculated when reports generated

## Reporting Periods

Supported periods:
- **Daily**: Single day P&L
- **Weekly**: 7-day rolling period
- **Monthly**: Current month, last month, custom months
- **Yearly**: Full year or custom year range
- **Custom**: Any date range

## Future Enhancements

Potential improvements:
- Manual expense entry for operating expenses
- Budget vs actual comparison
- Expense categories (rent, utilities, salaries, etc.)
- Automated daily calculation via cron job
- Email daily/weekly/monthly summaries
- Export P&L to PDF/Excel
- Charts and graphs for visual analysis
- Benchmarking against industry standards

## Troubleshooting

### No P&L data showing?
- Ensure you're logged in as admin, manager, or cashier
- Check that completed orders exist in the selected date range
- Verify products have cost values set

### Profits seem incorrect?
- Verify product costs are entered correctly
- Check that all orders have proper status (completed)
- Ensure no duplicate payments exist

### Migration failed?
- Stop the backend server
- Run migration script again
- Check database file permissions
- Verify SQLite is properly installed

## Testing

Test the feature:
1. Run migration: `node local-backend/db/migrations/run-migration.js`
2. Start backend server
3. Login and navigate to Reports
4. Generate sales report for any date range
5. Scroll down to see P&L section
6. Verify daily breakdown matches order data

## Support

For issues or questions about this feature, contact the development team or refer to the main documentation.
