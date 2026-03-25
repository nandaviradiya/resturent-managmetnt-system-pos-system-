# Installation Fix Guide

## Issue: Build Tools Required

The `better-sqlite3` package requires C++ build tools on Windows. Here are your options:

## Option 1: Install Build Tools (Recommended)

### Step 1: Install Windows Build Tools

Open PowerShell **as Administrator** and run:

```powershell
npm install --global windows-build-tools
```

This will install:
- Python 2.7
- Visual Studio Build Tools

**This may take 10-15 minutes.**

### Step 2: Install Dependencies

After build tools are installed:

```powershell
cd d:\resturant\pos-system\local-backend
npm install

cd ..\frontend
npm install
```

### Step 3: Initialize Database

```powershell
cd d:\resturant\pos-system\local-backend
node db\init.js
```

### Step 4: Run the Application

**Terminal 1 - Backend:**
```powershell
cd d:\resturant\pos-system\local-backend
npm run dev
```

**Terminal 2 - Frontend:**
```powershell
cd d:\resturant\pos-system\frontend
npm run dev
```

---

## Option 2: Use Pre-built Binary (Faster)

If Option 1 fails, try forcing pre-built binaries:

```powershell
cd d:\resturant\pos-system\local-backend
npm install --build-from-source=false

cd ..\frontend
npm install
```

---

## Option 3: Alternative SQLite Package

If both options above fail, we can switch to a different SQLite package.

Let me know and I'll modify the code to use `sql.js` (pure JavaScript, no build required).

---

## Verify Installation

After successful installation, verify with:

```powershell
cd d:\resturant\pos-system\local-backend
node -e "console.log('Node version:', process.version)"
node -e "const db = require('better-sqlite3'); console.log('SQLite OK')"
```

---

## Current Error Explanation

The error you're seeing:
```
npm error gyp ERR! node -v v24.12.0
```

This means `better-sqlite3` is trying to compile native C++ code but can't find the build tools.

**Solution**: Install windows-build-tools (Option 1) or use pre-built binaries (Option 2).

---

## Quick Commands Reference

### Navigate to project:
```powershell
cd d:\resturant\pos-system
```

### Install backend:
```powershell
cd local-backend
npm install
```

### Install frontend:
```powershell
cd ..\frontend
npm install
```

### Initialize database:
```powershell
cd ..\local-backend
node db\init.js
```

### Run backend:
```powershell
npm run dev
```

### Run frontend (new terminal):
```powershell
cd d:\resturant\pos-system\frontend
npm run dev
```

---

## Need Help?

Let me know which option you'd like to try, or if you encounter any errors!
