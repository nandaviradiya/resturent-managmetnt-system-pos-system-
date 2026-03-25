# Setup Guide - POS System

## Prerequisites

### Required Software
- **Node.js** 18.x or higher ([Download](https://nodejs.org/))
- **npm** 9.x or higher (comes with Node.js)
- **Git** (optional, for version control)

### For Android Builds (Optional)
- **Android Studio** with SDK Platform 33+
- **Java Development Kit (JDK)** 11 or higher

## Installation Steps

### 1. Install Dependencies

Open terminal/command prompt and navigate to the project directory:

```powershell
cd d:\resturant\pos-system
```

Install all dependencies:

```powershell
npm run install:all
```

This will install dependencies for:
- Root workspace
- Frontend (React + Electron)
- Local backend (Node.js + Express)
- Shared modules

### 2. Initialize Database

Initialize the SQLite database with sample data:

```powershell
cd local-backend
node db/init.js
```

You should see:
```
✅ Database initialized successfully
Database location: d:\resturant\pos-system\local-backend\db\pos.db
```

### 3. Configure Environment

Create environment file for local backend:

```powershell
cd local-backend
copy .env.example .env
```

Edit `.env` if needed (default values work for development).

## Running the Application

### Development Mode

You need to run **two terminals** simultaneously:

**Terminal 1 - Start Local Backend:**
```powershell
cd d:\resturant\pos-system\local-backend
npm run dev
```

You should see:
```
🚀 Local backend server running on http://localhost:3001
📊 Database: d:\resturant\pos-system\local-backend\db\pos.db
```

**Terminal 2 - Start Frontend:**
```powershell
cd d:\resturant\pos-system\frontend
npm run dev
```

The application will open in your default browser at `http://localhost:5173`

### Default Login Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Manager | `manager` | `manager123` |
| Cashier | `cashier` | `cashier123` |
| Waiter | `waiter` | `waiter123` |

> ⚠️ **IMPORTANT**: Change these passwords in production!

## Building for Production

### Windows Desktop Application

Build the Electron application:

```powershell
cd d:\resturant\pos-system\frontend
npm run build:windows
```

The installer will be created at:
```
frontend/dist-electron/POS-System-Setup.exe
```

### Android Application

1. **Install Capacitor** (if not already done):
```powershell
cd d:\resturant\pos-system
npm install -g @capacitor/cli
```

2. **Build frontend**:
```powershell
cd frontend
npm run build
```

3. **Initialize Capacitor** (first time only):
```powershell
npx cap init "POS System" com.possystem.app
npx cap add android
```

4. **Copy web assets**:
```powershell
npx cap copy android
npx cap sync android
```

5. **Open in Android Studio**:
```powershell
npx cap open android
```

6. Build APK from Android Studio:
   - Build → Build Bundle(s) / APK(s) → Build APK(s)
   - APK will be in `mobile/android/app/build/outputs/apk/`

## Testing the System

### 1. Test Restaurant Module

1. Login as **Waiter** or **Manager**
2. Click **Restaurant POS**
3. Click on an available table (green)
4. Add items from the menu
5. Close table and process payment

### 2. Test Retail Module

1. Login as **Cashier** or **Manager**
2. Click **Retail POS**
3. Search for products or scan barcode (use sample barcodes: `1234567890001` to `1234567890008`)
4. Add items to cart
5. Click **Checkout**

### 3. Test Inventory

1. Login as **Manager** or **Admin**
2. Click **Inventory**
3. View stock levels
4. Check "Low Stock Only" to see items needing reorder

### 4. Test Reports

1. Login as **Manager** or **Admin**
2. Click **Reports**
3. Select report type (Sales/Inventory/Tax)
4. Click **Generate Report**
5. Click **Export CSV** to download

## Troubleshooting

### Backend won't start
- Check if port 3001 is already in use
- Verify Node.js version: `node --version` (should be 18+)
- Delete `node_modules` and run `npm install` again

### Frontend won't start
- Check if port 5173 is already in use
- Clear browser cache
- Try `npm run build` then `npm run preview`

### Database errors
- Delete `local-backend/db/pos.db`
- Run `node db/init.js` again

### Electron build fails
- Install Windows Build Tools: `npm install --global windows-build-tools`
- Ensure you have Visual Studio Build Tools installed

## Network Configuration

### Access from Other Devices (Tablets/Phones)

1. Find your computer's IP address:
```powershell
ipconfig
```
Look for "IPv4 Address" (e.g., `192.168.1.100`)

2. Update frontend API configuration:

Edit `frontend/src/services/api.js`:
```javascript
const API_BASE_URL = 'http://192.168.1.100:3001/api';
```

3. Ensure firewall allows connections on port 3001

4. Access from other devices:
   - Open browser on tablet/phone
   - Navigate to `http://192.168.1.100:5173`

## Next Steps

- Configure hardware devices (see [HARDWARE.md](HARDWARE.md))
- Set up cloud backend for multi-device sync
- Customize product catalog and table layout
- Configure tax rates and receipt templates
- Set up automated backups

## Support

For issues or questions:
1. Check the [API Documentation](API.md)
2. Review [Hardware Integration Guide](HARDWARE.md)
3. Check database schema in `local-backend/db/schema.sql`
