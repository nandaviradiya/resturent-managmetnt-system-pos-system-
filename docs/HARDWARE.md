# Hardware Integration Guide

## Supported Hardware (MVP)

### ✅ Implemented in Current Version

#### 1. USB Barcode Scanners
- **Compatibility**: HID keyboard mode scanners
- **Supported Models**: 
  - Honeywell Voyager series
  - Symbol/Zebra LS series
  - Any USB scanner in keyboard emulation mode

**Setup:**
1. Connect scanner via USB
2. Scanner will work automatically as keyboard input
3. Scan barcodes in the retail checkout search field

**Testing:**
- Use sample barcodes: `1234567890001` through `1234567890008`
- Scanner input appears in search field automatically

#### 2. ESC/POS Receipt Printers
- **Compatibility**: Epson TM-series and compatible printers
- **Connection Types**: USB, Network (LAN), Bluetooth

**Setup:**
1. Install printer drivers from manufacturer
2. Configure printer in `local-backend/.env`:
```env
PRINTER_ENABLED=true
PRINTER_TYPE=usb
PRINTER_DEVICE=/dev/usb/lp0  # Windows: USB001
```

3. Test printing:
```javascript
// In local-backend/services/printService.js
const printReceipt = require('./services/printService');
printReceipt.printOrder(orderId);
```

**Supported Commands:**
- Receipt printing
- Kitchen ticket printing
- Logo printing (optional)
- Cut paper
- Open cash drawer (if connected)

## Phase 2 Hardware (Requires Vendor SDKs)

### 🔄 Planned for Future Implementation

#### 1. Cashmatic 460
- **Type**: Cash management system
- **Requirements**: Vendor SDK from Cashmatic
- **Features**: Automated cash counting, dispensing, reconciliation

**Integration Points:**
- Payment processing
- End-of-day reconciliation
- Cash drawer management

#### 2. PAX / Viva.com Terminals
- **Models**: A35, A920
- **Requirements**: PAX SDK or Viva.com API credentials
- **Features**: Card payments, contactless, chip & PIN

**Integration Points:**
- Payment processing in restaurant module
- Payment processing in retail module
- Transaction logging

#### 3. Scales
- **Supported Models**:
  - Bizerba
  - Elzab
  - Neptune2
  - Aclas OS6

**Requirements**: Serial/USB drivers and protocol documentation

**Integration Points:**
- Weight-based product pricing
- Produce department
- Bulk items

## Hardware Configuration

### Printer Configuration

Edit `local-backend/hardware/printerDriver.js`:

```javascript
const printerConfig = {
  type: 'network',  // 'usb', 'network', or 'bluetooth'
  address: '192.168.1.100',  // For network printers
  port: 9100,
  encoding: 'utf8',
  width: 48  // Characters per line
};
```

### Scanner Configuration

Most USB scanners work in HID mode without configuration. For advanced features:

```javascript
// local-backend/hardware/scannerDriver.js
const scannerConfig = {
  prefix: '',  // Prefix character
  suffix: '\n',  // Suffix character (usually Enter)
  minLength: 8,  // Minimum barcode length
  maxLength: 20  // Maximum barcode length
};
```

## Testing Hardware

### Test Receipt Printer

1. Create test script `local-backend/test-printer.js`:

```javascript
const printService = require('./services/printService');

async function testPrinter() {
  try {
    await printService.printTestReceipt();
    console.log('✅ Printer test successful');
  } catch (error) {
    console.error('❌ Printer test failed:', error);
  }
}

testPrinter();
```

2. Run test:
```powershell
node test-printer.js
```

### Test Barcode Scanner

1. Open retail checkout page
2. Focus on search field
3. Scan a product barcode
4. Product should appear automatically

## Troubleshooting

### Printer Issues

**Printer not detected:**
- Check USB connection
- Verify printer is powered on
- Check printer drivers installed
- Try different USB port

**Garbled output:**
- Check encoding setting (should be 'utf8' or 'cp437')
- Verify printer model compatibility
- Check paper width setting

**Network printer not responding:**
- Verify IP address
- Check firewall settings
- Ensure printer is on same network
- Try `ping 192.168.1.100`

### Scanner Issues

**Scanner not working:**
- Check USB connection
- Verify scanner is in HID/keyboard mode
- Test scanner in Notepad (should type characters)
- Check scanner configuration

**Wrong characters:**
- Scanner may be in wrong keyboard layout
- Reconfigure scanner for your region
- Check scanner manual for configuration barcodes

## Adding New Hardware

### Step 1: Create Driver

Create new file in `local-backend/hardware/`:

```javascript
// newDeviceDriver.js
class NewDeviceDriver {
  constructor(config) {
    this.config = config;
  }

  async connect() {
    // Connection logic
  }

  async sendCommand(command) {
    // Command logic
  }

  async disconnect() {
    // Cleanup
  }
}

module.exports = NewDeviceDriver;
```

### Step 2: Integrate with Service

Update relevant service to use new driver:

```javascript
const NewDeviceDriver = require('../hardware/newDeviceDriver');

const device = new NewDeviceDriver(config);
await device.connect();
await device.sendCommand('test');
```

### Step 3: Test

Create test script and verify functionality.

## Hardware Recommendations

### Budget Setup
- **Printer**: Epson TM-T20III (~$200)
- **Scanner**: Honeywell Voyager 1200g (~$100)
- **Total**: ~$300

### Professional Setup
- **Printer**: Epson TM-T88VI (~$400)
- **Scanner**: Symbol LS2208 (~$150)
- **Card Terminal**: PAX A920 (~$300)
- **Total**: ~$850

### Enterprise Setup
- **Printer**: Star TSP143IIIU (~$250)
- **Scanner**: Zebra DS2208 (~$200)
- **Card Terminal**: PAX A920 Pro (~$400)
- **Cash Management**: Cashmatic 460 (~$2000)
- **Scale**: Bizerba (~$500)
- **Total**: ~$3,350

## Security Considerations

- **Card Terminals**: Must be PCI-DSS compliant
- **Network**: Use encrypted connections for card data
- **Cash Drawers**: Physical security and access control
- **Printers**: Secure network printers with passwords

## Support & Drivers

### Epson Printers
- [Driver Downloads](https://epson.com/support)
- [ESC/POS Command Reference](https://reference.epson-biz.com/modules/ref_escpos/)

### Honeywell Scanners
- [Product Support](https://sps.honeywell.com/us/en/support)
- Configuration guides included with scanner

### PAX Terminals
- Contact PAX support for SDK access
- [Developer Portal](https://www.pax.com.cn/)

## Future Enhancements

- Kitchen Display System (KDS) integration
- Customer-facing display
- Self-service kiosks
- Mobile POS (tablets with Bluetooth printers)
- Loyalty card readers
- Signature capture pads
