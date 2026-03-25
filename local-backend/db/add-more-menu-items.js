const dbManager = require('./database');
const { v4: uuidv4 } = require('uuid');

const additionalFoodItems = [
    // More Starters & Appetizers
    { name: 'Onion Rings', category: 'Food', price: 110, sku: 'FOOD-OR001', barcode: '1234567890301' },
    { name: 'Cheese Sticks', category: 'Food', price: 130, sku: 'FOOD-CS001', barcode: '1234567890302' },
    { name: 'Mozzarella Sticks', category: 'Food', price: 150, sku: 'FOOD-MS001', barcode: '1234567890303' },
    { name: 'Nachos with Cheese', category: 'Food', price: 140, sku: 'FOOD-NC001', barcode: '1234567890304' },
    { name: 'Bruschetta', category: 'Food', price: 120, sku: 'FOOD-BRU001', barcode: '1234567890305' },
    { name: 'Stuffed Mushrooms', category: 'Food', price: 160, sku: 'FOOD-SM001', barcode: '1234567890306' },
    { name: 'Chicken Wings (6 pcs)', category: 'Food', price: 180, sku: 'FOOD-CW001', barcode: '1234567890307' },
    { name: 'Buffalo Wings', category: 'Food', price: 200, sku: 'FOOD-BW001', barcode: '1234567890308' },

    // More Main Course - Indian Specialties
    { name: 'Palak Paneer', category: 'Food', price: 220, sku: 'FOOD-PP001', barcode: '1234567890309' },
    { name: 'Malai Kofta', category: 'Food', price: 240, sku: 'FOOD-MK001', barcode: '1234567890310' },
    { name: 'Chole Bhature', category: 'Food', price: 180, sku: 'FOOD-CB002', barcode: '1234567890311' },
    { name: 'Rajma Chawal', category: 'Food', price: 160, sku: 'FOOD-RC001', barcode: '1234567890312' },
    { name: 'Aloo Paratha', category: 'Food', price: 90, sku: 'FOOD-AP001', barcode: '1234567890313' },
    { name: 'Gobi Manchurian', category: 'Food', price: 190, sku: 'FOOD-GM001', barcode: '1234567890314' },
    { name: 'Paneer 65', category: 'Food', price: 210, sku: 'FOOD-P65001', barcode: '1234567890315' },
    { name: 'Hyderabadi Biryani', category: 'Food', price: 270, sku: 'FOOD-HB001', barcode: '1234567890316' },

    // More Chinese Specialties
    { name: 'Schezwan Fried Rice', category: 'Food', price: 190, sku: 'FOOD-SFR001', barcode: '1234567890317' },
    { name: 'Triple Schezwan Rice', category: 'Food', price: 210, sku: 'FOOD-TSR001', barcode: '1234567890318' },
    { name: 'Dragon Chicken', category: 'Food', price: 250, sku: 'FOOD-DC001', barcode: '1234567890319' },
    { name: 'Chicken Lollipop', category: 'Food', price: 230, sku: 'FOOD-CL001', barcode: '1234567890320' },
    { name: 'Spring Rolls (8 pcs)', category: 'Food', price: 140, sku: 'FOOD-SR001', barcode: '1234567890321' },
    { name: 'Crispy Corn', category: 'Food', price: 170, sku: 'FOOD-CC002', barcode: '1234567890322' },
    { name: 'Veg Momos (10 pcs)', category: 'Food', price: 130, sku: 'FOOD-VM001', barcode: '1234567890323' },
    { name: 'Chicken Momos (10 pcs)', category: 'Food', price: 160, sku: 'FOOD-CM001', barcode: '1234567890324' },

    // Burgers & Sandwiches
    { name: 'Classic Cheeseburger', category: 'Food', price: 180, sku: 'FOOD-CCB001', barcode: '1234567890325' },
    { name: 'Chicken Burger', category: 'Food', price: 200, sku: 'FOOD-CHB001', barcode: '1234567890326' },
    { name: 'Veggie Burger', category: 'Food', price: 160, sku: 'FOOD-VB002', barcode: '1234567890327' },
    { name: 'Club Sandwich', category: 'Food', price: 190, sku: 'FOOD-CS002', barcode: '1234567890328' },
    { name: 'Grilled Sandwich', category: 'Food', price: 150, sku: 'FOOD-GS001', barcode: '1234567890329' },
    { name: 'Paneer Sandwich', category: 'Food', price: 170, sku: 'FOOD-PS001', barcode: '1234567890330' },

    // More Desserts
    { name: 'Chocolate Cake Slice', category: 'Food', price: 120, sku: 'FOOD-CCS001', barcode: '1234567890331' },
    { name: 'Cheesecake Slice', category: 'Food', price: 150, sku: 'FOOD-CHS001', barcode: '1234567890332' },
    { name: 'Apple Pie', category: 'Food', price: 130, sku: 'FOOD-APIE001', barcode: '1234567890333' },
    { name: 'Tiramisu', category: 'Food', price: 180, sku: 'FOOD-TIR001', barcode: '1234567890334' },
    { name: 'Fruit Salad', category: 'Food', price: 100, sku: 'FOOD-FS001', barcode: '1234567890335' },
    { name: 'Pastry (Assorted)', category: 'Food', price: 80, sku: 'FOOD-PAS001', barcode: '1234567890336' },
    { name: 'Donut', category: 'Food', price: 60, sku: 'FOOD-DON001', barcode: '1234567890337' },
    { name: 'Waffles', category: 'Food', price: 140, sku: 'FOOD-WAF001', barcode: '1234567890338' },

    // Continental & Italian
    { name: 'Lasagna', category: 'Food', price: 280, sku: 'FOOD-LAS001', barcode: '1234567890339' },
    { name: 'Fettuccine Alfredo', category: 'Food', price: 240, sku: 'FOOD-FA001', barcode: '1234567890340' },
    { name: 'Spaghetti Bolognese', category: 'Food', price: 260, sku: 'FOOD-SB001', barcode: '1234567890341' },
    { name: 'Garlic Bread with Cheese', category: 'Food', price: 110, sku: 'FOOD-GBC001', barcode: '1234567890342' },
    { name: 'Bruschetta with Tomato', category: 'Food', price: 130, sku: 'FOOD-BRT001', barcode: '1234567890343' },
    { name: 'Minestrone Soup', category: 'Food', price: 120, sku: 'FOOD-MIN001', barcode: '1234567890344' },
    { name: 'Cream of Mushroom Soup', category: 'Food', price: 140, sku: 'FOOD-CMS001', barcode: '1234567890345' },

    // South Indian
    { name: 'Masala Dosa', category: 'Food', price: 130, sku: 'FOOD-MD002', barcode: '1234567890346' },
    { name: 'Plain Dosa', category: 'Food', price: 90, sku: 'FOOD-PD001', barcode: '1234567890347' },
    { name: 'Paper Dosa', category: 'Food', price: 110, sku: 'FOOD-PAD001', barcode: '1234567890348' },
    { name: 'Idli (2 pcs)', category: 'Food', price: 80, sku: 'FOOD-ID001', barcode: '1234567890349' },
    { name: 'Vada (2 pcs)', category: 'Food', price: 90, sku: 'FOOD-VD001', barcode: '1234567890350' },
    { name: 'Pongal', category: 'Food', price: 120, sku: 'FOOD-PONG001', barcode: '1234567890351' },
    { name: 'Upma', category: 'Food', price: 100, sku: 'FOOD-UPM001', barcode: '1234567890352' },
    { name: 'Poori (3 pcs)', category: 'Food', price: 110, sku: 'FOOD-POO001', barcode: '1234567890353' },

    // Breakfast Items
    { name: 'Pancakes (3 pcs)', category: 'Food', price: 160, sku: 'FOOD-PAN001', barcode: '1234567890354' },
    { name: 'French Toast', category: 'Food', price: 140, sku: 'FOOD-FT001', barcode: '1234567890355' },
    { name: 'Omelette (2 eggs)', category: 'Food', price: 120, sku: 'FOOD-OME001', barcode: '1234567890356' },
    { name: 'Boiled Eggs (2 pcs)', category: 'Food', price: 60, sku: 'FOOD-BEG001', barcode: '1234567890357' },
    { name: 'Toast with Butter', category: 'Food', price: 70, sku: 'FOOD-TB001', barcode: '1234567890358' },
];

const additionalBeverages = [
    // Premium Beverages
    { name: 'Mojito (Virgin)', category: 'Beverage', price: 150, sku: 'BEV-MOJ001', barcode: '1234567890401' },
    { name: 'Iced Tea', category: 'Beverage', price: 90, sku: 'BEV-ITE001', barcode: '1234567890402' },
    { name: 'Arnold Palmer', category: 'Beverage', price: 120, sku: 'BEV-ARP001', barcode: '1234567890403' },
    { name: 'Sparkling Water', category: 'Beverage', price: 70, sku: 'BEV-SW001', barcode: '1234567890404' },
    { name: 'Coconut Water', category: 'Beverage', price: 80, sku: 'BEV-COW001', barcode: '1234567890405' },
    { name: 'Aloe Vera Juice', category: 'Beverage', price: 90, sku: 'BEV-AVJ001', barcode: '1234567890406' },
    { name: 'Pomegranate Juice', category: 'Beverage', price: 100, sku: 'BEV-POJ001', barcode: '1234567890407' },
    { name: 'Pineapple Juice', category: 'Beverage', price: 85, sku: 'BEV-PIJ001', barcode: '1234567890408' },

    // Mocktails
    { name: 'Blue Lagoon', category: 'Beverage', price: 160, sku: 'BEV-BL001', barcode: '1234567890409' },
    { name: 'Virgin Mojito', category: 'Beverage', price: 140, sku: 'BEV-VM001', barcode: '1234567890410' },
    { name: 'Sunset Cooler', category: 'Beverage', price: 130, sku: 'BEV-SC001', barcode: '1234567890411' },
    { name: 'Berry Blast', category: 'Beverage', price: 150, sku: 'BEV-BBL001', barcode: '1234567890412' },
    { name: 'Citrus Splash', category: 'Beverage', price: 120, sku: 'BEV-CSPL001', barcode: '1234567890413' },

    // Energy & Sports Drinks
    { name: 'Red Bull', category: 'Beverage', price: 180, sku: 'BEV-RB001', barcode: '1234567890414' },
    { name: 'Monster Energy', category: 'Beverage', price: 170, sku: 'BEV-ME001', barcode: '1234567890415' },
    { name: 'Gatorade', category: 'Beverage', price: 120, sku: 'BEV-GAT001', barcode: '1234567890416' },
    { name: 'Powerade', category: 'Beverage', price: 110, sku: 'BEV-POW001', barcode: '1234567890417' },

    // Imported Beverages
    { name: 'San Pellegrino', category: 'Beverage', price: 150, sku: 'BEV-SPP001', barcode: '1234567890418' },
    { name: 'Perrier', category: 'Beverage', price: 160, sku: 'BEV-PER001', barcode: '1234567890419' },
    { name: 'Evian', category: 'Beverage', price: 140, sku: 'BEV-EVI001', barcode: '1234567890420' },
];

async function addMoreMenuItems() {
    try {
        console.log('Initializing database...');
        await dbManager.initialize();

        console.log('Adding even more food and beverage items...');

        const allItems = [...additionalFoodItems, ...additionalBeverages];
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
        console.log(`   Additional Food Items: ${additionalFoodItems.length}`);
        console.log(`   Additional Beverages: ${additionalBeverages.length}`);
        console.log(`   Total Added: ${allItems.length}`);

    } catch (error) {
        console.error('❌ Error:', error);
    }
}

addMoreMenuItems();