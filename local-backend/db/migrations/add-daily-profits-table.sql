-- Migration script to add daily P&L tracking table
-- Run this script to add the new table for storing daily profit calculations

-- Daily Profits table - stores calculated profit at end of each day
CREATE TABLE IF NOT EXISTS daily_profits (
    id TEXT PRIMARY KEY,
    date TEXT UNIQUE NOT NULL,
    total_revenue REAL DEFAULT 0,
    total_cost_of_goods REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    operating_expenses REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    total_orders INTEGER DEFAULT 0,
    total_transactions INTEGER DEFAULT 0,
    restaurant_revenue REAL DEFAULT 0,
    retail_revenue REAL DEFAULT 0,
    payment_breakdown TEXT, -- JSON string with breakdown by method
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Index for fast date-based queries
CREATE INDEX IF NOT EXISTS idx_daily_profits_date ON daily_profits(date);

-- Insert today's date if it doesn't exist (will be updated throughout the day)
-- This is handled automatically by the backend
