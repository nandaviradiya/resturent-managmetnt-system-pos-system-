const dbManager = require('./database');
const { v4: uuidv4 } = require('uuid');

const foodItems = [
    // Starters / Appetizers
    { name: 'Paneer Tikka', category: 'Food', price: 180, sku: 'FOOD-PT001', barcode: '1234567890101' },
    { name: 'Chicken Tikka', category: 'Food', price: 220, sku: 'FOOD-CT001', barcode: '1234567890102' },
    { name: 'Veg Spring Roll', category: 'Food', price: 120, sku: 'FOOD-VSR001', barcode: '1234567890103' },
    { name: 'French Fries', category: 'Food', price: 100, sku: 'FOOD-FF001', barcode: '1234567890104' },
    { name: 'Garlic Bread', category: 'Food', price: 90, sku: 'FOOD-GB001', barcode: '1234567890105' },

    // Main Course - Indian
    { name: 'Butter Chicken', category: 'Food', price: 280, sku: 'FOOD-BC001', barcode: '1234567890106' },
    { name: 'Paneer Butter Masala', category: 'Food', price: 240, sku: 'FOOD-PBM001', barcode: '1234567890107' },
    { name: 'Dal Makhani', category: 'Food', price: 180, sku: 'FOOD-DM001', barcode: '1234567890108' },
    { name: 'Chicken Biryani', category: 'Food', price: 250, sku: 'FOOD-CB001', barcode: '1234567890109' },
    { name: 'Veg Biryani', category: 'Food', price: 200, sku: 'FOOD-VB001', barcode: '1234567890110' },
    { name: 'Mutton Rogan Josh', category: 'Food', price: 350, sku: 'FOOD-MRJ001', barcode: '1234567890111' },
    { name: 'Kadai Paneer', category: 'Food', price: 230, sku: 'FOOD-KP001', barcode: '1234567890112' },

    // Rice & Breads
    { name: 'Naan', category: 'Food', price: 40, sku: 'FOOD-NAAN001', barcode: '1234567890113' },
    { name: 'Butter Naan', category: 'Food', price: 50, sku: 'FOOD-BN001', barcode: '1234567890114' },
    { name: 'Garlic Naan', category: 'Food', price: 60, sku: 'FOOD-GN001', barcode: '1234567890115' },
    { name: 'Tandoori Roti', category: 'Food', price: 30, sku: 'FOOD-TR001', barcode: '1234567890116' },
    { name: 'Jeera Rice', category: 'Food', price: 120, sku: 'FOOD-JR001', barcode: '1234567890117' },
    { name: 'Plain Rice', category: 'Food', price: 80, sku: 'FOOD-PR001', barcode: '1234567890118' },

    // Chinese
    { name: 'Veg Fried Rice', category: 'Food', price: 150, sku: 'FOOD-VFR001', barcode: '1234567890119' },
    { name: 'Chicken Fried Rice', category: 'Food', price: 180, sku: 'FOOD-CFR001', barcode: '1234567890120' },
    { name: 'Veg Hakka Noodles', category: 'Food', price: 140, sku: 'FOOD-VHN001', barcode: '1234567890121' },
    { name: 'Chicken Hakka Noodles', category: 'Food', price: 170, sku: 'FOOD-CHN001', barcode: '1234567890122' },
    { name: 'Manchurian (Dry)', category: 'Food', price: 160, sku: 'FOOD-MD001', barcode: '1234567890123' },
    { name: 'Chilli Chicken', category: 'Food', price: 220, sku: 'FOOD-CC001', barcode: '1234567890124' },

    // Pizza & Pasta
    { name: 'Margherita Pizza', category: 'Food', price: 250, sku: 'FOOD-MP001', barcode: '1234567890125' },
    { name: 'Chicken Pizza', category: 'Food', price: 320, sku: 'FOOD-CP001', barcode: '1234567890126' },
    { name: 'Veg Pizza', category: 'Food', price: 280, sku: 'FOOD-VP001', barcode: '1234567890127' },
    { name: 'White Pasta', category: 'Food', price: 200, sku: 'FOOD-WP001', barcode: '1234567890128' },
    { name: 'Red Pasta', category: 'Food', price: 200, sku: 'FOOD-RP001', barcode: '1234567890129' },

    // Desserts
    { name: 'Gulab Jamun', category: 'Food', price: 60, sku: 'FOOD-GJ001', barcode: '1234567890130' },
    { name: 'Ice Cream (Scoop)', category: 'Food', price: 50, sku: 'FOOD-IC001', barcode: '1234567890131' },
    { name: 'Brownie with Ice Cream', category: 'Food', price: 150, sku: 'FOOD-BIC001', barcode: '1234567890132' },
    { name: 'Rasgulla', category: 'Food', price: 60, sku: 'FOOD-RG001', barcode: '1234567890133' },
];

const beverages = [
    // Cold Drinks
    { name: 'Coca Cola', category: 'Beverage', price: 50, sku: 'BEV-CC001', barcode: '1234567890201' },
    { name: 'Sprite', category: 'Beverage', price: 50, sku: 'BEV-SP001', barcode: '1234567890202' },
    { name: 'Fanta', category: 'Beverage', price: 50, sku: 'BEV-FT001', barcode: '1234567890203' },
    { name: 'Thumbs Up', category: 'Beverage', price: 50, sku: 'BEV-TU001', barcode: '1234567890204' },
    { name: 'Mineral Water', category: 'Beverage', price: 20, sku: 'BEV-MW001', barcode: '1234567890205' },

    // Juices
    { name: 'Fresh Lime Soda', category: 'Beverage', price: 60, sku: 'BEV-FLS001', barcode: '1234567890206' },
    { name: 'Fresh Lime Water', category: 'Beverage', price: 50, sku: 'BEV-FLW001', barcode: '1234567890207' },
    { name: 'Orange Juice', category: 'Beverage', price: 80, sku: 'BEV-OJ001', barcode: '1234567890208' },
    { name: 'Watermelon Juice', category: 'Beverage', price: 70, sku: 'BEV-WJ001', barcode: '1234567890209' },
    { name: 'Mango Juice', category: 'Beverage', price: 90, sku: 'BEV-MJ001', barcode: '1234567890210' },

    // Shakes & Smoothies
    { name: 'Chocolate Shake', category: 'Beverage', price: 120, sku: 'BEV-CS001', barcode: '1234567890211' },
    { name: 'Vanilla Shake', category: 'Beverage', price: 110, sku: 'BEV-VS001', barcode: '1234567890212' },
    { name: 'Strawberry Shake', category: 'Beverage', price: 130, sku: 'BEV-SS001', barcode: '1234567890213' },
    { name: 'Mango Shake', category: 'Beverage', price: 120, sku: 'BEV-MS001', barcode: '1234567890214' },
    { name: 'Banana Shake', category: 'Beverage', price: 100, sku: 'BEV-BS001', barcode: '1234567890215' },

    // Hot Beverages
    { name: 'Tea', category: 'Beverage', price: 30, sku: 'BEV-TEA001', barcode: '1234567890216' },
    { name: 'Coffee', category: 'Beverage', price: 40, sku: 'BEV-COF001', barcode: '1234567890217' },
    { name: 'Green Tea', category: 'Beverage', price: 50, sku: 'BEV-GT001', barcode: '1234567890218' },
    { name: 'Hot Chocolate', category: 'Beverage', price: 80, sku: 'BEV-HC001', barcode: '1234567890219' },
    { name: 'Cappuccino', category: 'Beverage', price: 100, sku: 'BEV-CAP001', barcode: '1234567890220' },
    { name: 'Latte', category: 'Beverage', price: 110, sku: 'BEV-LAT001', barcode: '1234567890221' },

    // Lassi & Traditional
    { name: 'Sweet Lassi', category: 'Beverage', price: 70, sku: 'BEV-SL001', barcode: '1234567890222' },
    { name: 'Salted Lassi', category: 'Beverage', price: 70, sku: 'BEV-SAL001', barcode: '1234567890223' },
    { name: 'Mango Lassi', category: 'Beverage', price: 90, sku: 'BEV-ML001', barcode: '1234567890224' },
    { name: 'Buttermilk', category: 'Beverage', price: 40, sku: 'BEV-BM001', barcode: '1234567890225' },
];

async function addMenuItems() {
    try {
        console.log('Initializing database...');
        await dbManager.initialize();

        console.log('Adding more food and beverage items...');

        const allItems = [...foodItems, ...beverages];
        let added = 0;
        let skipped = 0;

        for (const item of allItems) {
            try {
                // Check if SKU already exists
                const existing = dbManager.get('SELECT id FROM products WHERE sku = ?', [item.sku]);

                if (existing) {
                    skipped++;
                    continue;
                }

                dbManager.run(
                    `INSERT INTO products (id, name, sku, barcode, category, price, stock_quantity, reorder_level)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        uuidv4(),
                        item.name,
                        item.sku,
                        item.barcode,
                        item.category,
                        item.price,
                        100, // stock_quantity
                        20   // reorder_level
                    ]
                );
                added++;
            } catch (err) {
                console.error(`Failed to add ${item.name}:`, err.message);
            }
        }

        console.log(`\n✅ Successfully added ${added} new items`);
        console.log(`⏭️  Skipped ${skipped} existing items`);
        console.log(`\n📋 Menu Summary:`);
        console.log(`   Food Items: ${foodItems.length}`);
        console.log(`   Beverages: ${beverages.length}`);
        console.log(`   Total: ${allItems.length}`);

    } catch (error) {
        console.error('❌ Error:', error);
    }
}

addMenuItems();
