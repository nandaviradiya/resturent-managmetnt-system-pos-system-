# Quick Start Guide

## ⚠️ Important: Navigate to Project Directory First!

```powershell
cd d:\resturant\pos-system
```

## Step 1: Install Dependencies

**Option A - Install All at Once:**
```powershell
cd d:\resturant\pos-system
npm install
cd local-backend
npm install
cd ..\frontend
npm install
cd ..
```

**Option B - Use Install Script (after fixing):**
```powershell
npm run install:all
```

## Step 2: Initialize Database

```powershell
cd local-backend
node db\init.js
cd ..
```

You should see:
```
✅ Database initialized successfully
```

## Step 3: Start Backend Server

**Open Terminal 1:**
```powershell
cd d:\resturant\pos-system\local-backend
npm run dev
```

Wait for:
```
🚀 Local backend server running on http://localhost:3001
```

## Step 4: Start Frontend

**Open Terminal 2 (new window):**
```powershell
cd d:\resturant\pos-system\frontend
npm run dev
```

Browser will open at: `http://localhost:5173`

## Step 5: Login

Use these credentials:
- **Username**: `admin`
- **Password**: `admin123`

## Common Issues

### Error: "Cannot find package.json"
**Solution**: Make sure you're in the correct directory
```powershell
cd d:\resturant\pos-system
```

### Error: "node-escpos not found"
**Solution**: This has been fixed. Run:
```powershell
cd local-backend
npm install
```

### PowerShell "&&" Error
**Solution**: Use separate commands in PowerShell:
```powershell
cd local-backend
node db\init.js
```

NOT: `cd local-backend && node db\init.js` (this is bash syntax)

## Quick Test

1. Login as `admin` / `admin123`
2. Click **Restaurant POS**
3. Click table **T1**
4. Add items to order
5. Click **Close Table & Pay**

Done! 🎉
