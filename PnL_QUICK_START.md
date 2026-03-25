# 🚀 Quick Start - P&L Feature

## 3-Step Setup

```bash
# 1. Run Migration
node local-backend/db/migrations/run-migration.js

# 2. Start Server (if not running)
npm start --prefix local-backend

# 3. Test It
node test-daily-pnl.js
```

## Using the Feature

### In Browser:
1. Go to `http://localhost:5173`
2. Login: `admin` / `admin123`
3. Click **Reports** → **Sales Report**
4. Select **"This Month"**
5. Click **Generate Report**
6. Scroll to **💰 Profit & Loss Statement**

### What You'll See:
- 💵 Total Revenue
- 📉 Cost of Goods Sold  
- 📈 Gross Profit
- 💎 Net Profit
- 📊 Daily Breakdown Table
- 🍽️ Restaurant vs 🛍️ Retail Split
- 📋 Key Performance Metrics

## Quick Commands

| Task | Command |
|------|---------|
| Setup | `node local-backend/db/migrations/run-migration.js` |
| Test API | `node test-daily-pnl.js` |
| Test Bills | `node test-bills-paid.js` |
| Start Backend | `npm start --prefix local-backend` |
| Start Frontend | `npm run dev --prefix frontend` |

## Features at a Glance

✅ **Auto-calculates** daily profits  
✅ **Stores** in database permanently  
✅ **Shows** revenue, costs, profits  
✅ **Splits** restaurant vs retail  
✅ **Tracks** by payment method  
✅ **Displays** profit margins  
✅ **Compares** date ranges  
✅ **Exports** to CSV  

## Who Can See It?

👤 **Admin** - ✅ Yes  
👤 **Manager** - ✅ Yes  
👤 **Cashier** - ✅ Yes  
👤 **Waiter** - ❌ No  

## Date Filters

Quick filters available:
- **Today** - Current day only
- **This Month** - 1st to today
- **Last Month** - Previous month
- **Last 7 Days** - Rolling week
- **Last 30 Days** - Rolling month
- **Custom** - Pick any range

## Key Metrics Shown

### Financial:
- Total Revenue
- COGS
- Gross Profit
- Net Profit
- Profit Margin %

### Operational:
- Total Orders
- Avg Order Value
- Avg Daily Revenue
- Avg Daily Profit

### Breakdown:
- Restaurant Revenue
- Retail Revenue
- Payment Methods

## Troubleshooting

**No data?**
→ Ensure completed orders exist

**Wrong amounts?**
→ Check product costs are set

**Can't see section?**
→ Verify you're admin/manager/cashier

**Migration failed?**
→ Install sqlite3: `npm install sqlite3`

## Next Steps

1. ✅ Run migration
2. ✅ Generate first report
3. ✅ Review daily trends
4. ✅ Analyze profit margins
5. ✅ Make data-driven decisions

---

**That's it! You're ready to track profits! 🎉**

For full docs, see:
- `DAILY_PNL_FEATURE.md` - Complete guide
- `PnL_SETUP_GUIDE.md` - Detailed setup
- `IMPLEMENTATION_SUMMARY.md` - Technical details
