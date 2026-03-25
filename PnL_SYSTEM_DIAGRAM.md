# Daily P&L System Architecture

## System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         POS SYSTEM                              │
│                                                                 │
│  ┌──────────┐      ┌──────────┐      ┌──────────┐             │
│  │ Customer │─────▶│  Order   │─────▶│ Payment  │             │
│  │  Places  │      │ Created  │      │ Recorded │             │
│  └──────────┘      └──────────┘      └──────────┘             │
│                          │                    │                 │
│                          ▼                    ▼                 │
│                   ┌──────────────┐    ┌──────────────┐         │
│                   │ orders table │    │ payments tbl │         │
│                   └──────────────┘    └──────────────┘         │
│                          │                    │                 │
│                          └────────┬───────────┘                 │
│                                   │                             │
│                                   ▼                             │
│                    ┌────────────────────────┐                   │
│                    │  Manager Generates     │                   │
│                    │     Sales Report       │                   │
│                    └────────────────────────┘                   │
│                                   │                             │
│                                   ▼                             │
│              ┌────────────────────────────────────┐             │
│              │  calculateDailyProfit(date)        │             │
│              │                                    │             │
│              │  1. Get completed orders           │             │
│              │  2. Sum revenue                    │             │
│              │  3. Calculate COGS                 │             │
│              │  4. Compute gross profit           │             │
│              │  5. Break down by type             │             │
│              │  6. Analyze payment methods        │             │
│              └────────────────────────────────────┘             │
│                                   │                             │
│                                   ▼                             │
│              ┌────────────────────────────────────┐             │
│              │  storeDailyProfit(date, data)      │             │
│              │                                    │             │
│              │  INSERT OR REPLACE INTO            │             │
│              │  daily_profits table               │             │
│              └────────────────────────────────────┘             │
│                                   │                             │
│                                   ▼                             │
│                    ┌────────────────────────┐                   │
│                    │   daily_profits table  │                   │
│                    │   (Permanent Storage)  │                   │
│                    └────────────────────────┘                   │
│                                   │                             │
│                                   ▼                             │
│              ┌────────────────────────────────────┐             │
│              │  GET /reports/pnl                  │             │
│              │  (Query by date range)             │             │
│              └────────────────────────────────────┘             │
│                                   │                             │
│                                   ▼                             │
│              ┌────────────────────────────────────┐             │
│              │  ReportsPage.jsx                   │             │
│              │  Display P&L Statement             │             │
│              │                                    │             │
│              │  - Summary Cards                   │             │
│              │  - Profit Margin Banner            │             │
│              │  - Daily Breakdown Table           │             │
│              │  - Revenue Split Charts            │             │
│              │  - Key Metrics Panel               │             │
│              └────────────────────────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
```

## Database Schema Relationships

```
┌─────────────────┐         ┌─────────────────┐
│    orders       │         │   products      │
│─────────────────│         │─────────────────│
│ id              │◄────────│ id              │
│ order_number    │         │ name            │
│ type            │         │ cost            │
│ status          │         │ price           │
│ total           │         │ stock_quantity  │
│ created_at      │         └─────────────────┘
└─────────────────┘
         │
         │ order_id
         ▼
┌─────────────────┐         ┌─────────────────┐
│ order_items     │         │   payments      │
│─────────────────│         │─────────────────│
│ order_id        │◄────────│ order_id        │
│ product_id      │         │ method          │
│ quantity        │         │ amount          │
│ unit_price      │         │ created_at      │
│ subtotal        │         └─────────────────┘
└─────────────────┘
         │
         │ product_id
         ▼
┌─────────────────┐
│    products     │ (cost calculation)
└─────────────────┘


After Calculation:
┌─────────────────────────────────────────────────┐
│           daily_profits (NEW)                   │
│─────────────────────────────────────────────────│
│ id                                              │
│ date ◄────── Calculated per day                │
│ total_revenue                                   │
│ total_cost_of_goods                             │
│ gross_profit                                    │
│ net_profit                                      │
│ total_orders                                    │
│ restaurant_revenue                              │
│ retail_revenue                                  │
│ payment_breakdown (JSON)                        │
│ created_at, updated_at                          │
└─────────────────────────────────────────────────┘
```

## API Endpoint Flow

```
Frontend                         Backend                      Database
   │                                │                            │
   │  POST /recalculate-today       │                            │
   ├───────────────────────────────►│                            │
   │                                │  SELECT orders (completed) │
   │                                ├───────────────────────────►│
   │                                │  Return order data         │
   │                                ◄───────────────────────────┤
   │                                │                            │
   │                                │ Calculate profit           │
   │                                │                            │
   │                                │ INSERT/REPLACE daily_profits
   │                                ├───────────────────────────►│
   │                                │ Success                    │
   │                                ◄───────────────────────────┤
   │  Return today's P&L            │                            │
   ◄───────────────────────────────┤                            │
   │                                │                            │
   │                                │                            │
   │  GET /pnl?start=&end=          │                            │
   ├───────────────────────────────►│                            │
   │                                │ SELECT daily_profits       │
   │                                ├───────────────────────────►│
   │                                │ Return stored data         │
   │                                ◄───────────────────────────┤
   │  Return P&L report             │                            │
   ◄───────────────────────────────┤                            │
   │                                │                            │
   │                                │                            │
   │  GET /sales?start=&end=        │                            │
   ├───────────────────────────────►│                            │
   │                                │ Get sales data             │
   │                                │ + Auto-calculate profits   │
   │                                ├───────────────────────────►│
   │                                │ Store in daily_profits     │
   │                                ◄───────────────────────────┤
   │  Return sales + trigger        │                            │
   │  profit calculation            │                            │
   ◄───────────────────────────────┤                            │
```

## Data Calculation Flow

```
For each DATE in report range:
│
├─► Step 1: Query Completed Orders
│   └─► SELECT * FROM orders 
│       WHERE status='completed' 
│       AND DATE(created_at) = ?
│
├─► Step 2: Calculate Revenue
│   └─► SUM(order.total) → total_revenue
│       Filter by type → restaurant_revenue, retail_revenue
│
├─► Step 3: Calculate COGS
│   ├─► For each order:
│   │   └─► Get order_items
│   │       └─► JOIN products ON product_id
│   │           └─► quantity × product.cost
│   └─► SUM(all costs) → total_cost_of_goods
│
├─► Step 4: Calculate Profits
│   ├─► total_revenue - total_cost_of_goods = gross_profit
│   └─► gross_profit - operating_expenses = net_profit
│
├─► Step 5: Analyze Payments
│   └─► SELECT method, SUM(amount) 
│       FROM payments 
│       GROUP BY method
│       → JSON string
│
└─► Step 6: Store Record
    └─► INSERT OR REPLACE INTO daily_profits
        WITH ALL CALCULATED VALUES
```

## Frontend Component Structure

```
ReportsPage.jsx
│
├─► State Management
│   ├─ reportType (sales/inventory/tax)
│   ├─ startDate, endDate
│   ├─ reportData (from API)
│   └─ pnlData (from /reports/pnl)
│
├─► Quick Filters
│   ├─ Today
│   ├─ This Month
│   ├─ Last Month
│   ├─ Last 7 Days
│   ├─ Last 30 Days
│   └─ Custom Range
│
├─► Generate Report Button
│   └─► Calls /reports/sales
│       └─► Auto-triggers profit calculation
│           └─► Fetches /reports/pnl
│
└─► Display Sections
    │
    ├─► Standard Sales Report
    │   ├─ Summary Cards
    │   ├─ Bills Paid Section
    │   ├─ Top Products
    │   └─ Daily Breakdown
    │
    └─► 💰 P&L Statement (NEW!)
        │
        ├─ Summary Cards (4)
        │   ├─ Total Revenue
        │   ├─ COGS
        │   ├─ Gross Profit
        │   └─ Net Profit
        │
        ├─ Profit Margin Banner
        │   ├─ Margin %
        │   ├─ Total Orders
        │   └─ Avg Order Value
        │
        ├─ Daily Breakdown Table
        │   ├─ Date
        │   ├─ Revenue
        │   ├─ COGS
        │   ├─ Gross Profit
        │   ├─ Orders
        │   └─ Margin %
        │
        ├─ Revenue by Type
        │   ├─ Restaurant (with bar)
        │   └─ Retail (with bar)
        │
        └─ Key Metrics
            ├─ Avg Daily Revenue
            ├─ Avg Daily Profit
            ├─ Avg Order Value
            └─ Days in Period
```

## Permission Flow

```
User Login
    │
    ▼
Check User Role
    │
    ├─► Admin ──────┐
    │               │
    ├─► Manager ────┼──► Show P&L Section ✅
    │               │
    ├─► Cashier ────┘
    │
    └─► Waiter/Other ──► Hide P&L Section ❌
```

## Automatic Triggers

```
Event: User generates Sales Report
    │
    ▼
Backend receives GET /reports/sales
    │
    ▼
Query completed orders for date range
    │
    ▼
For each unique date in results:
    │
    ├─► Check if daily_profits record exists
    │
    ├─► If exists: UPDATE with new calculation
    │
    └─► If not exists: INSERT new record
        │
        ▼
Calculate all metrics:
    - Revenue
    - COGS
    - Profits
    - Splits
    - Payment breakdown
        │
        ▼
Store in database (permanent)
    │
    ▼
Return to frontend
    │
    ▼
Display in UI
```

## Security Model

```
┌─────────────────────────────────────────┐
│         Authentication Layer            │
│         (JWT Token Validation)          │
└─────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│         Authorization Layer             │
│         (Role-Based Access Control)     │
│                                         │
│  Allowed Roles:                         │
│  - admin                                │
│  - manager                              │
│  - cashier                              │
└─────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│         Data Layer                      │
│         (Read-Only for P&L)             │
│                                         │
│  - Can VIEW daily_profits               │
│  - Cannot manually EDIT                 │
│  - Auto-calculated only                 │
└─────────────────────────────────────────┘
```

This architecture ensures:
✅ Data integrity (calculated, not manual)
✅ Security (role-based access)
✅ Performance (indexed queries)
✅ Reliability (permanent storage)
✅ Scalability (efficient design)
