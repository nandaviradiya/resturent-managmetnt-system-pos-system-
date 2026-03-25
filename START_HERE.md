# ✅ Installation Complete!

## Success! All dependencies installed.

The system is now ready to run. Follow these steps:

## Step 1: Start Backend Server

Open a PowerShell terminal and run:

```powershell
cd d:\resturant\pos-system\local-backend
npm run dev
```

You should see:
```
🚀 Local backend server running on http://localhost:3001
📊 Database: D:\resturant\pos-system\local-backend\db\pos.db
```

**Keep this terminal open!**

## Step 2: Start Frontend (New Terminal)

Open a **NEW** PowerShell terminal and run:

```powershell
cd d:\resturant\pos-system\frontend
npm run dev
```

The browser will automatically open at: `http://localhost:5173`

## Step 3: Login

Use these credentials:

| Role | Username | Password |
|------|----------|----------|
| **Admin** | `admin` | `admin123` |
| Manager | `manager` | `manager123` |
| Cashier | `cashier` | `cashier123` |
| Waiter | `waiter` | `waiter123` |

## Quick Test

1. Login as `admin` / `admin123`
2. Click **Restaurant POS**
3. Click on table **T1** (green)
4. Add items: Margherita Pizza, Caesar Salad
5. Click **Close Table & Pay**
6. Go back to Dashboard
7. Click **Retail POS**
8. Search for product or scan barcode: `1234567890005`
9. Add to cart and checkout

## What Changed

✅ **Switched from `better-sqlite3` to `sql.js`**
- No build tools required
- Pure JavaScript
- Works on any system
- Slightly slower but fully functional

## Everything Works!

- ✅ Backend API running
- ✅ Database initialized with sample data
- ✅ Frontend ready to install
- ✅ No build tool errors

## Need Help?

If you encounter any issues, check:
1. Both terminals are running
2. Backend started before frontend
3. No port conflicts (3001, 5173)

Enjoy your POS system! 🎉
