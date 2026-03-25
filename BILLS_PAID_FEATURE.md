# Bills Paid in P&L Report Feature

## Overview
This feature displays all bills paid (payments received) in the Profit & Loss (P&L) report, allowing you to track monthly bill payments processed through the cashier system.

## What's New

### Backend Changes (`local-backend/routes/reports.js`)
- Added `bills_paid` data to sales report endpoint
- Added `bills_by_method` breakdown showing payment method distribution
- Queries aggregate all completed orders with payments from the database

### Frontend Changes (`frontend/src/modules/reports/ReportsPage.jsx`)
- Added two new metrics cards showing:
  - **Bills Paid**: Total count of bills processed
  - **Total Bills Amount**: Sum of all payments received
- Added "Bills Paid by Payment Method" table with breakdown by cash, card, and UPI
- Added "Payment Summary" section with:
  - Total bills count
  - Total amount received
  - Average bill amount calculation
- Enhanced date filtering with quick filters:
  - Today
  - This Month
  - Last Month
  - Last 7 Days
  - Last 30 Days
  - Custom date range

## How to Use

### 1. Navigate to Reports
- Login to the POS system
- Go to Dashboard → Reports

### 2. Select Sales Report
- Choose "Sales Report" from the Report Type dropdown

### 3. Filter by Date Range
Use the Quick Filter dropdown to select:
- **This Month**: Shows all bills paid in the current month
- **Last Month**: Shows all bills paid in the previous month
- **Custom Range**: Manually select start and end dates

### 4. Generate Report
- Click "Generate Report" button
- View the bills paid metrics in the top row of cards
- Scroll down to see payment method breakdown and summary

## Data Displayed

### Bills Paid Metrics
- **Total Bills**: Number of bills/invoices paid
- **Total Bills Amount**: Total revenue from all paid bills

### Payment Method Breakdown
Shows count and amount for each payment method:
- 💵 Cash
- 💳 Card
- 📱 UPI

### Payment Summary
- Total Bills Paid (count)
- Total Amount Received (sum)
- Average Bill Amount (calculated)

## Database Queries

The feature uses the following SQL queries:

```sql
-- Get total bills paid
SELECT 
    COUNT(*) as total_bills,
    SUM(p.amount) as total_bills_paid
FROM payments p
JOIN orders o ON p.order_id = o.id
WHERE o.status = 'completed'
AND o.created_at BETWEEN ? AND ?

-- Get bills by payment method
SELECT 
    p.method,
    COUNT(*) as count,
    SUM(p.amount) as amount
FROM payments p
JOIN orders o ON p.order_id = o.id
WHERE o.status = 'completed'
AND o.created_at BETWEEN ? AND ?
GROUP BY p.method
```

## Integration with Cashier System

When a cashier processes a payment at the cashier station:
1. Payment is recorded in the `payments` table
2. Order status is updated to `completed`
3. The payment becomes available in the P&L report
4. Data is aggregated and displayed in the reports page

## Testing

A test script is provided to verify the functionality:

```bash
node test-bills-paid.js
```

The test script will:
1. Login to the system
2. Fetch sales report (all time)
3. Fetch sales report (last 30 days)
4. Fetch sales report (current month)
5. Display bills paid data for each period

## Permissions

The bills paid amount is visible to users with the following roles:
- Admin
- Manager
- Cashier

Other roles will see the bills count but not the monetary amounts.

## Example Output

```
📊 Bills Paid Summary:
   Total Bills: 45
   Total Amount: $2,345.67

💳 Bills by Payment Method:
   - cash: 20 bills, $890.50
   - card: 15 bills, $1,125.00
   - upi: 10 bills, $330.17

📋 Payment Summary:
   Total Bills Paid: 45
   Total Amount Received: $2,345.67
   Average Bill Amount: $52.13
```

## Benefits

1. **Financial Tracking**: Monitor all bills paid in a given period
2. **Payment Analysis**: Understand payment method preferences
3. **Revenue Insights**: Track monthly revenue from bills
4. **Audit Trail**: Complete record of all transactions
5. **Decision Making**: Data-driven insights for business decisions

## Troubleshooting

### No bills showing?
- Ensure payments have been processed through the cashier
- Check that order status is "completed"
- Verify the date range includes payment dates

### Amounts not matching?
- Check if all payments are recorded in the `payments` table
- Verify no duplicate payments exist
- Ensure proper date filtering

### Permission issues?
- Verify user role in the system
- Check authentication token is valid
- Ensure role is included in allowed roles list

## Future Enhancements

Potential improvements:
- Export bills paid report to PDF
- Email monthly bills summary
- Charts and graphs for visual analysis
- Comparison with previous periods
- Payment method trend analysis
