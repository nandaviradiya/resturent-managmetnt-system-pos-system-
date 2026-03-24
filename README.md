# Unified Restaurant + Retail POS System

A production-ready, cross-platform point-of-sale system that seamlessly handles both restaurant table service and retail checkout operations.

## Features

### Restaurant Module
- **Live Table Management**: Visual table layout with real-time status updates
- **Order Processing**: Create, modify, and send orders to kitchen
- **Table Operations**: Open, seat, split, merge, and close tables
- **Flexible Payments**: Split bills, partial payments, multiple payment methods

### Retail Module
- **Fast Checkout**: Barcode scanning with quick payment processing
- **Product Lookup**: Search by name, SKU, or barcode
- **Weight-Based Items**: Support for scales integration
- **Receipt Printing**: Automatic receipt generation

### Shared Features
- **Real-Time Inventory**: Automatic stock updates from all sales channels
- **Offline-First**: Full functionality without internet connection
- **Cloud Sync**: Background synchronization with conflict resolution
- **Role-Based Access**: Admin, Manager, Cashier, and Waiter roles
- **Hardware Integration**: Printers, scanners, scales, card terminals
- **Reports & Analytics**: Sales, inventory, and tax reports with CSV/PDF export

## Platform Support

- **Windows Desktop**: Electron-based .exe application
- **Android Tablets**: Optimized for in-store tablets
- **Android Mobile**: Handheld devices for floor staff

## Technology Stack

- **Frontend**: React + Electron (Windows), Capacitor (Android)
- **Local Backend**: Node.js + Express + SQLite
- **Cloud Backend**: NestJS + PostgreSQL
- **Hardware**: ESC/POS printers, USB scanners, serial scales, card terminals

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- For Android builds: Android Studio and Java 11+

### Installation

1. **Clone and install dependencies**:
```bash
cd d:\resturant\pos-system
npm run install:all
```

2. **Start local backend**:
```bash
npm run dev:local
```

3. **Start frontend (Windows)**:
```bash
npm run dev:frontend
```

### Building for Production

**Windows Desktop**:
```bash
npm run build:windows
```
Output: `frontend/dist/POS-System-Setup.exe`

**Android**:
```bash
npm run build:android
```
Output: `mobile/android/app/build/outputs/apk/release/app-release.apk`

## Default Login Credentials

- **Admin**: `admin` / `111`
- **Manager**: `manager` / `222`
- **Cashier**: `cashier` / `333`
- **Waiter**: `waiter` / `444`

- to change the passoword follow this step:-
-   step 1:- code this git directory.
-   step 2:- install any code editor and setup it in your pc.
-   step 3:- open this directory in code editor.
-   step 4:- now go to local-backend file and go to db file and find seed-users.js file.
-   step 5:- in that there is seedUsers function.
-   step 6:- and save it.

- so follow this step to change the password
  
> **⚠️ IMPORTANT**: Change these credentials in production!

## Project Structure

```
pos-system/
├── frontend/              # React UI (Electron wrapper)
├── local-backend/         # Local API + SQLite
├── cloud-backend/         # Cloud API + PostgreSQL
├── mobile/                # Capacitor Android wrapper
├── shared/                # Shared types and utilities
├── docs/                  # Documentation
└── scripts/               # Build scripts
```

## Documentation

- [Setup Guide](docs/SETUP.md) - Detailed installation and configuration
- [API Documentation](docs/API.md) - REST API reference
- [Hardware Integration](docs/HARDWARE.md) - Supported devices and setup
- [Third-Party Licenses](docs/LICENSES.md) - Open source attributions

## Hardware Support

### Included in MVP
- ✅ ESC/POS Receipt Printers (USB/LAN/Bluetooth)
- ✅ USB Barcode Scanners (HID mode)

### Phase 2 (Requires Vendor SDKs)
- 🔄 Cashmatic 460
- 🔄 PAX / Viva.com Terminals (A35, A920)
- 🔄 Scales (Bizerba, Elzab, Neptune2, Aclas OS6)

## Development

### Run in Development Mode
```bash
# Terminal 1: Local backend
npm run dev:local

# Terminal 2: Frontend
npm run dev:frontend

# Terminal 3: Cloud backend (optional)
npm run dev:cloud
```

### Testing
```bash
npm test
```

## License

MIT License - See [LICENSES.md](docs/LICENSES.md) for third-party attributions.

## Support

For issues, questions, or feature requests, please refer to the documentation in the `docs/` directory.
