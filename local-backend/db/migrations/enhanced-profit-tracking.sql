-- Migration script to add enhanced profit tracking tables
-- This creates separate tables for daily, monthly, and yearly profit aggregation
-- Run this script to upgrade the profit tracking system

-- Enhanced Daily Profits table with additional fields
CREATE TABLE IF NOT EXISTS daily_profits (
    id TEXT PRIMARY KEY,
    date TEXT UNIQUE NOT NULL,
    day INTEGER NOT NULL,           -- Day of month (1-31)
    month INTEGER NOT NULL,         -- Month (1-12)
    year INTEGER NOT NULL,          -- Year (e.g., 2026)
    day_of_week TEXT NOT NULL,      -- Day name (Monday, Tuesday, etc.)
    
    -- Revenue fields
    total_revenue REAL DEFAULT 0,
    total_cost_of_goods REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    operating_expenses REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    
    -- Order metrics
    total_orders INTEGER DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    average_order_value REAL DEFAULT 0,
    
    -- Revenue breakdown
    restaurant_revenue REAL DEFAULT 0,
    retail_revenue REAL DEFAULT 0,
    
    -- Payment breakdown (JSON string)
    payment_breakdown TEXT,
    
    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Monthly Profits Summary table
CREATE TABLE IF NOT EXISTS monthly_profits (
    id TEXT PRIMARY KEY,
    month INTEGER NOT NULL,         -- Month (1-12)
    year INTEGER NOT NULL,          -- Year (e.g., 2026)
    month_name TEXT NOT NULL,       -- Month name (January, February, etc.)
    
    -- Revenue fields
    total_revenue REAL DEFAULT 0,
    total_cost_of_goods REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    operating_expenses REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    
    -- Order metrics
    total_orders INTEGER DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    average_order_value REAL DEFAULT 0,
    days_active INTEGER DEFAULT 0,  -- Number of days with data
    
    -- Revenue breakdown
    restaurant_revenue REAL DEFAULT 0,
    retail_revenue REAL DEFAULT 0,
    
    -- Daily averages
    avg_daily_revenue REAL DEFAULT 0,
    avg_daily_profit REAL DEFAULT 0,
    
    -- Payment breakdown (JSON string)
    payment_breakdown TEXT,
    
    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    
    UNIQUE(month, year)
);

-- Yearly Profits Summary table
CREATE TABLE IF NOT EXISTS yearly_profits (
    id TEXT PRIMARY KEY,
    year INTEGER NOT NULL UNIQUE,   -- Year (e.g., 2026)
    
    -- Revenue fields
    total_revenue REAL DEFAULT 0,
    total_cost_of_goods REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    operating_expenses REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    
    -- Order metrics
    total_orders INTEGER DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    average_order_value REAL DEFAULT 0,
    months_active INTEGER DEFAULT 0, -- Number of months with data
    
    -- Revenue breakdown
    restaurant_revenue REAL DEFAULT 0,
    retail_revenue REAL DEFAULT 0,
    
    -- Monthly averages
    avg_monthly_revenue REAL DEFAULT 0,
    avg_monthly_profit REAL DEFAULT 0,
    
    -- Best performing month
    best_month TEXT,                -- Month name with highest profit
    best_month_profit REAL DEFAULT 0,
    
    -- Payment breakdown (JSON string)
    payment_breakdown TEXT,
    
    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_daily_profits_date ON daily_profits(date);
CREATE INDEX IF NOT EXISTS idx_daily_profits_month ON daily_profits(month);
CREATE INDEX IF NOT EXISTS idx_daily_profits_year ON daily_profits(year);
CREATE INDEX IF NOT EXISTS idx_monthly_profits_month_year ON monthly_profits(month, year);
CREATE INDEX IF NOT EXISTS idx_yearly_profits_year ON yearly_profits(year);

-- Add comment to tables
-- Note: SQLite doesn't support COMMENT, but we can document here:
-- daily_profits: Stores daily profit calculations with date components for easy aggregation
-- monthly_profits: Aggregated monthly summaries calculated from daily data
-- yearly_profits: Aggregated yearly summaries calculated from monthly data
