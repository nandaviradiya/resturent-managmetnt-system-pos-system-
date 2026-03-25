import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';
import './SharedTableView.css';

const SharedTableView = () => {
    const [tables, setTables] = useState([]);
    const [selectedTable, setSelectedTable] = useState(null);
    const [products, setProducts] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [loading, setLoading] = useState(true);
    const { user } = useAuthStore();
    const navigate = useNavigate();

    const canEdit = user?.role === 'waiter';

    useEffect(() => {
        fetchTables();
        fetchProducts();
    }, []);

    const fetchTables = async () => {
        try {
            const response = await api.get('/restaurant/tables');
            setTables(response.data.data);
            setLoading(false);

            if (selectedTable) {
                const updatedTable = response.data.data.find(t => t.id === selectedTable.id);
                if (updatedTable?.current_order_id) {
                    const detailResponse = await api.get(`/restaurant/tables/${selectedTable.id}`);
                    setSelectedTable(detailResponse.data.data);
                } else {
                    setSelectedTable(null);
                }
            }
        } catch (error) {
            console.error('Failed to fetch tables:', error);
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            console.log('Fetching products...');
            const response = await api.get('/retail/products');
            console.log('Products response:', response.data);
            const foodBevItems = response.data.data.filter(p => p.category === 'Food' || p.category === 'Beverage');
            console.log('Filtered Food & Beverage items:', foodBevItems.length, foodBevItems);
            setProducts(foodBevItems);
        } catch (error) {
            console.error('Failed to fetch products:', error);
        }
    };

    const openTable = async (tableId) => {
        if (!canEdit) {
            alert('Only waiters can modify tables');
            return;
        }

        try {
            await api.post(`/restaurant/tables/${tableId}/open`, { guests: 2 });
            fetchTables();
            const response = await api.get(`/restaurant/tables/${tableId}`);
            setSelectedTable(response.data.data);
        } catch (error) {
            alert('Failed to open table');
        }
    };

    const selectTable = async (table) => {
        if (table.status === 'available') {
            // Just select the table for viewing, don't change status
            try {
                const response = await api.get(`/restaurant/tables/${table.id}`);
                setSelectedTable(response.data.data);
            } catch (error) {
                alert('Failed to load table details');
            }
        } else if (table.current_order_id) {
            // Table is occupied or has an order - show details
            try {
                const response = await api.get(`/restaurant/tables/${table.id}`);
                setSelectedTable(response.data.data);
            } catch (error) {
                alert('Failed to load table details');
            }
        }
    };

    const addItem = async (productId) => {
        if (!canEdit) {
            alert('Only waiters can add items to orders');
            return;
        }

        if (!selectedTable?.current_order_id) {
            alert('No active order on this table');
            return;
        }

        try {
            console.log('Adding item:', productId, 'to order:', selectedTable.current_order_id);

            // Add the item
            const addResponse = await api.post(`/restaurant/orders/${selectedTable.current_order_id}/items`, {
                product_id: productId,
                quantity: 1
            });

            console.log('Add item response:', addResponse.data);

            // Wait a moment for database to commit
            await new Promise(resolve => setTimeout(resolve, 100));

            // Refresh the selected table to show updated items and totals
            console.log('Fetching updated table details...');
            const tableResponse = await api.get(`/restaurant/tables/${selectedTable.id}`);
            console.log('Updated table data:', tableResponse.data);

            setSelectedTable(tableResponse.data.data);

            // Also refresh the tables list to update the total on the table card
            await fetchTables();

            console.log('Item added successfully');
        } catch (error) {
            console.error('Add item error:', error);
            console.error('Error details:', error.response?.data);
            alert(error.response?.data?.error || 'Failed to add item');
        }
    };

    const closeTable = async () => {
        if (!canEdit) {
            alert('Only waiters can close tables');
            return;
        }

        if (!selectedTable) return;

        const confirmed = window.confirm(
            `Close table ${selectedTable.table_number}? Total: ₹${selectedTable.current_order?.total?.toFixed(2)}`
        );
        if (!confirmed) return;

        try {
            await api.post(`/restaurant/tables/${selectedTable.id}/close`, {
                payment_method: 'cash',
                amount: selectedTable.current_order.total
            });
            setSelectedTable(null);
            fetchTables();
            alert('Table closed successfully!');
        } catch (error) {
            alert('Failed to close table');
        }
    };

    const changeTableStatus = async (tableId, newStatus) => {
        if (!canEdit) {
            alert('Only waiters can change table status');
            return;
        }

        try {
            const currentTable = tables.find(t => t.id === tableId);

            // If trying to mark available while table has an active order with items,
            // use closeAndSendToCashier flow instead of resetting the table directly.
            if (newStatus === 'available' && currentTable?.current_order_id) {
                // If bill already sent, don't allow reset from here
                if (currentTable.current_order?.status === 'ready_for_payment') {
                    alert('⚠️ This bill is already sent to the cashier. Please wait for the cashier to process the payment.');
                    return;
                }
                // Otherwise delegate to the proper send-bill flow
                await closeAndSendToCashier(tableId);
                return;
            }

            // Normal status change (e.g. marking as occupied for a table with no order)
            const response = await api.patch(`/restaurant/tables/${tableId}/status`, {
                status: newStatus
            });

            const updatedTable = response.data.data;
            setTables(prevTables =>
                prevTables.map(t => t.id === tableId ? updatedTable : t)
            );

            if (newStatus === 'available' && selectedTable?.id === tableId) {
                setSelectedTable(null);
            }

            alert(`Table status changed to ${newStatus}`);
        } catch (error) {
            console.error('Status change error:', error);
            alert(error.response?.data?.error || 'Failed to change table status');
        }
    };

    const getStatusColor = (status) => {
        const colors = {
            available: '#10b981',
            occupied: '#ef4444',
            reserved: '#f59e0b',
            cleaning: '#6b7280'
        };
        return colors[status] || '#6b7280';
    };

    const getRoleBadgeColor = () => {
        const colors = {
            admin: 'badge-danger',
            manager: 'badge-warning',
            cashier: 'badge-info',
            waiter: 'badge-success',
            cook: 'badge-success'
        };
        return colors[user?.role] || 'badge-info';
    };

    const categories = ['All', 'Food', 'Beverage'];

    // Helper function to categorize food items
    const categorizeFood = (productName) => {
        const name = productName.toLowerCase();

        // Starters & Appetizers
        if (['paneer tikka', 'chicken tikka', 'veg spring roll', 'french fries', 'garlic bread', 'onion rings', 'cheese sticks', 'mozzarella sticks', 'nachos', 'bruschetta', 'stuffed mushrooms', 'chicken wings', 'buffalo wings', 'spring rolls', 'crispy corn', 'momos'].some(item => name.includes(item))) {
            return 'Starters';
        }

        // Indian Main Course
        if (['butter chicken', 'paneer butter masala', 'dal makhani', 'chicken biryani', 'veg biryani', 'mutton rogan josh', 'kadai paneer', 'palak paneer', 'malai kofta', 'chole bhature', 'rajma chawal', 'aloo paratha', 'gobi manchurian', 'paneer 65', 'hyderabadi biryani'].some(item => name.includes(item))) {
            return 'Indian Main Course';
        }

        // Chinese
        if (['fried rice', 'noodles', 'manchurian', 'chilli chicken', 'dragon chicken', 'lollipop', 'schezwan'].some(item => name.includes(item))) {
            return 'Chinese';
        }

        // Breads & Rice
        if (['naan', 'roti', 'rice', 'dosa', 'idli', 'vada', 'pongal', 'upma', 'poori'].some(item => name.includes(item))) {
            return 'Breads & Rice';
        }

        // Burgers & Sandwiches
        if (['burger', 'sandwich', 'club sandwich', 'grilled sandwich', 'pancake', 'french toast', 'omelette', 'toast', 'eggs'].some(item => name.includes(item))) {
            return 'Burgers & Sandwiches';
        }

        // Pizza & Pasta
        if (['pizza', 'pasta', 'lasagna', 'spaghetti', 'fettuccine'].some(item => name.includes(item))) {
            return 'Pizza & Pasta';
        }

        // Desserts
        if (['gulab jamun', 'ice cream', 'brownie', 'rasgulla', 'cake', 'cheesecake', 'pie', 'tiramisu', 'fruit salad', 'pastry', 'donut', 'waffles'].some(item => name.includes(item))) {
            return 'Desserts';
        }

        // Soups
        if (['soup', 'minestrone', 'cream of mushroom'].some(item => name.includes(item))) {
            return 'Soups';
        }

        // Salads
        if (name.includes('salad')) {
            return 'Salads';
        }

        return 'Others';
    };

    // Helper function to categorize beverages
    const categorizeBeverage = (productName) => {
        const name = productName.toLowerCase();

        // Cold Drinks
        if (['coca cola', 'sprite', 'fanta', 'thumbs up', 'mineral water', 'water', 'sparkling water', 'coconut water', 'san pellegrino', 'perrier', 'evian'].some(item => name.includes(item))) {
            return 'Cold Drinks';
        }

        // Juices
        if (['juice', 'lime', 'orange', 'watermelon', 'mango', 'pineapple', 'pomegranate', 'aloe vera'].some(item => name.includes(item))) {
            return 'Fresh Juices';
        }

        // Shakes & Smoothies
        if (['shake', 'smoothie', 'mango shake', 'vanilla shake', 'strawberry shake', 'chocolate shake', 'banana shake'].some(item => name.includes(item))) {
            return 'Shakes & Smoothies';
        }

        // Hot Beverages
        if (['tea', 'coffee', 'green tea', 'hot chocolate', 'cappuccino', 'latte', 'iced tea'].some(item => name.includes(item))) {
            return 'Hot Beverages';
        }

        // Traditional
        if (['lassi', 'buttermilk', 'sweet lassi', 'salted lassi'].some(item => name.includes(item))) {
            return 'Traditional';
        }

        // Mocktails & Premium
        if (['mojito', 'blue lagoon', 'virgin', 'mocktail', 'sunset cooler', 'berry blast', 'citrus splash', 'arnold palmer'].some(item => name.includes(item))) {
            return 'Mocktails & Premium';
        }

        // Energy Drinks
        if (['red bull', 'monster energy', 'gatorade', 'powerade', 'energy'].some(item => name.includes(item))) {
            return 'Energy Drinks';
        }

        return 'Others';
    };

    const filteredProducts = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const closeAndSendToCashier = async (tableId) => {
        if (!canEdit) {
            alert('Only waiters can close bills');
            return;
        }

        const confirmed = window.confirm(
            'Send this bill to cashier for payment?\n\nThe table will remain occupied until the cashier processes the payment.'
        );

        if (!confirmed) return;

        try {
            // Mark order as ready for payment (sent to cashier)
            await api.post(`/restaurant/tables/${tableId}/ready-for-payment`);

            // Refresh tables list and the selected table to reflect updated order status
            await fetchTables();
            const tableResponse = await api.get(`/restaurant/tables/${tableId}`);
            setSelectedTable(tableResponse.data.data);

            alert('✅ Bill sent to cashier! The table is now waiting for payment.');

            console.log('✅ Bill sent to cashier - table still occupied until cashier processes payment');
        } catch (error) {
            console.error('Close bill error:', error);
            alert(error.response?.data?.error || 'Failed to send bill to cashier');
        }
    };

    if (loading) {
        return <div className="loading">Loading...</div>;
    }

    return (
        <div className="shared-table-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Restaurant Tables</h1>
                <div className="header-info">
                    <span className={`badge ${getRoleBadgeColor()}`}>{user?.role}</span>
                    {!canEdit && <span className="view-only-badge">👁️ View Only</span>}
                </div>
            </header>

            <div className="table-layout-content">
                <div className="tables-section">
                    <div className="section-header">
                        <h2>Tables</h2>
                    </div>

                    <div className="tables-grid">
                        {tables.map((table) => (
                            <div
                                key={table.id}
                                className={`table-card ${table.id === selectedTable?.id ? 'selected' : ''} ${!canEdit && table.status === 'available' ? 'disabled' : ''}`}
                                onClick={() => selectTable(table)}
                                style={{ borderColor: getStatusColor(table.status) }}
                            >
                                <div className="table-number">{table.table_number}</div>
                                <div className="table-status" style={{ color: getStatusColor(table.status) }}>
                                    {table.status}
                                </div>
                                {table.current_order_id && (
                                    <div className="table-total">
                                        ₹{tables.find(t => t.id === table.id)?.current_order?.total?.toFixed(2) || '0.00'}
                                    </div>
                                )}
                                {canEdit && (
                                    <div className="table-actions" onClick={(e) => e.stopPropagation()}>
                                        {table.status === 'available' ? (
                                            <button
                                                className="status-btn occupied-btn"
                                                onClick={() => changeTableStatus(table.id, 'occupied')}
                                            >
                                                Mark Occupied
                                            </button>
                                        ) : table.current_order?.status === 'ready_for_payment' ? (
                                            <div className="bill-sent-chip">📋 Bill at Cashier</div>
                                        ) : (
                                            <button
                                                className="status-btn available-btn"
                                                onClick={() => changeTableStatus(table.id, 'available')}
                                            >
                                                Mark Available
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="legend">
                        <h3>Legend:</h3>
                        <div className="legend-items">
                            <div className="legend-item">
                                <span className="legend-color" style={{ background: '#10b981' }}></span>
                                <span>Available</span>
                            </div>
                            <div className="legend-item">
                                <span className="legend-color" style={{ background: '#ef4444' }}></span>
                                <span>Occupied</span>
                            </div>
                            <div className="legend-item">
                                <span className="legend-color" style={{ background: '#f59e0b' }}></span>
                                <span>Reserved</span>
                            </div>
                        </div>
                    </div>
                </div>

                {selectedTable && selectedTable.current_order && (
                    <div className="order-section">
                        <div className="order-header">
                            <h2>Table {selectedTable.table_number}</h2>
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <span className="badge badge-info">{selectedTable.current_order.order_number}</span>
                                {selectedTable.current_order.status && (
                                    <span className="badge badge-success">
                                        {selectedTable.current_order.status === 'ready'
                                            ? 'Ready from Kitchen'
                                            : selectedTable.current_order.status === 'preparing'
                                            ? 'Preparing in Kitchen'
                                            : selectedTable.current_order.status === 'pending'
                                            ? 'Sent to Kitchen'
                                            : selectedTable.current_order.status}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="order-items">
                            <h3>Current Order</h3>
                            {selectedTable.current_order.items?.length > 0 ? (
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Item</th>
                                            <th>Qty</th>
                                            <th>Price</th>
                                            <th>Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedTable.current_order.items.map((item) => (
                                            <tr key={item.id}>
                                                <td>{item.product_name}</td>
                                                <td>{item.quantity}</td>
                                                <td>₹{item.unit_price.toFixed(2)}</td>
                                                <td>₹{item.subtotal.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-secondary">No items yet</p>
                            )}
                        </div>

                        {canEdit &&
                            selectedTable.current_order.status !== 'ready_for_payment' &&
                            selectedTable.current_order.status !== 'completed' && (
                            <div className="menu-section">
                                <h3>Menu - Add Items</h3>

                                <div className="menu-filters">
                                    <input
                                        type="text"
                                        placeholder="Search menu..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="menu-search"
                                    />
                                    <div className="category-filters">
                                        {categories.map(cat => (
                                            <button
                                                key={cat}
                                                className={`category-btn ${categoryFilter === cat ? 'active' : ''}`}
                                                onClick={() => setCategoryFilter(cat)}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="menu-items-categorized">
                                    {/* Food Categories */}
                                    {(categoryFilter === 'All' || categoryFilter === 'Food') && (
                                        <>
                                            {/* Group food items by category */}
                                            {(() => {
                                                const foodItems = filteredProducts.filter(p => p.category === 'Food');
                                                const categorized = {};

                                                foodItems.forEach(item => {
                                                    const category = categorizeFood(item.name);
                                                    if (!categorized[category]) {
                                                        categorized[category] = [];
                                                    }
                                                    categorized[category].push(item);
                                                });

                                                const categoryEmojis = {
                                                    'Starters': '🥗',
                                                    'Indian Main Course': '🍛',
                                                    'Chinese': '🥡',
                                                    'Breads & Rice': '🍚',
                                                    'Burgers & Sandwiches': '🍔',
                                                    'Pizza & Pasta': '🍕',
                                                    'Desserts': '🍰',
                                                    'Soups': '🍲',
                                                    'Salads': '🥗',
                                                    'Others': '🍽️'
                                                };

                                                return Object.entries(categorized)
                                                    .sort(([a], [b]) => a.localeCompare(b))
                                                    .map(([categoryName, items]) => (
                                                        items.length > 0 && (
                                                            <div key={categoryName} className="menu-category">
                                                                <h4 className="category-title">{categoryEmojis[categoryName] || '🍽️'} {categoryName}</h4>
                                                                <div className="menu-items">
                                                                    {items
                                                                        .sort((a, b) => a.name.localeCompare(b.name))
                                                                        .map((product) => (
                                                                            <div key={product.id} className="menu-item" onClick={() => addItem(product.id)}>
                                                                                <div className="menu-item-info">
                                                                                    <div className="menu-item-name">{product.name}</div>
                                                                                </div>
                                                                                <div className="menu-item-price">₹{product.price.toFixed(2)}</div>
                                                                            </div>
                                                                        ))
                                                                    }
                                                                </div>
                                                            </div>
                                                        )
                                                    ));
                                            })()}
                                        </>
                                    )}

                                    {/* Beverage Categories */}
                                    {(categoryFilter === 'All' || categoryFilter === 'Beverage') && (
                                        <>
                                            {/* Group beverage items by category */}
                                            {(() => {
                                                const bevItems = filteredProducts.filter(p => p.category === 'Beverage');
                                                const categorized = {};

                                                bevItems.forEach(item => {
                                                    const category = categorizeBeverage(item.name);
                                                    if (!categorized[category]) {
                                                        categorized[category] = [];
                                                    }
                                                    categorized[category].push(item);
                                                });

                                                const categoryEmojis = {
                                                    'Cold Drinks': '🥤',
                                                    'Fresh Juices': '🍊',
                                                    'Shakes & Smoothies': '🥛',
                                                    'Hot Beverages': '☕',
                                                    'Traditional': '🥄',
                                                    'Mocktails & Premium': '🍹',
                                                    'Energy Drinks': '⚡',
                                                    'Others': '🧃'
                                                };

                                                return Object.entries(categorized)
                                                    .sort(([a], [b]) => a.localeCompare(b))
                                                    .map(([categoryName, items]) => (
                                                        items.length > 0 && (
                                                            <div key={categoryName} className="menu-category">
                                                                <h4 className="category-title">{categoryEmojis[categoryName] || '🧃'} {categoryName}</h4>
                                                                <div className="menu-items">
                                                                    {items
                                                                        .sort((a, b) => a.name.localeCompare(b.name))
                                                                        .map((product) => (
                                                                            <div key={product.id} className="menu-item" onClick={() => addItem(product.id)}>
                                                                                <div className="menu-item-info">
                                                                                    <div className="menu-item-name">{product.name}</div>
                                                                                </div>
                                                                                <div className="menu-item-price">₹{product.price.toFixed(2)}</div>
                                                                            </div>
                                                                        ))
                                                                    }
                                                                </div>
                                                            </div>
                                                        )
                                                    ));
                                            })()}
                                        </>
                                    )}

                                    {filteredProducts.length === 0 && (
                                        <p className="text-secondary text-center">No items found</p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="order-summary">
                            <div className="summary-row">
                                <span>Subtotal:</span>
                                <span>₹{selectedTable.current_order.subtotal?.toFixed(2)}</span>
                            </div>
                            <div className="summary-row">
                                <span>Tax (10%):</span>
                                <span>₹{selectedTable.current_order.tax?.toFixed(2)}</span>
                            </div>
                            <div className="summary-row total">
                                <span>Total:</span>
                                <span>₹{selectedTable.current_order.total?.toFixed(2)}</span>
                            </div>
                        </div>

                        {canEdit ? (
                            selectedTable.current_order.status === 'ready_for_payment' ? (
                                <div className="order-actions">
                                    <div className="bill-sent-indicator">
                                        <span className="bill-sent-icon">✅</span>
                                        <div className="bill-sent-text">
                                            <strong>Bill Sent to Cashier</strong>
                                            <p>Waiting for payment to be processed</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="order-actions">
                                    {selectedTable.current_order.status === 'pending' &&
                                        selectedTable.current_order.items?.length > 0 && (
                                            <button
                                                onClick={async () => {
                                                    try {
                                        await api.patch(
                                            `/restaurant/orders/${selectedTable.current_order.id}/status`,
                                            { status: 'preparing' }
                                        );
                                                        await fetchTables();
                                                        const tableResponse = await api.get(
                                                            `/restaurant/tables/${selectedTable.id}`
                                                        );
                                                        setSelectedTable(tableResponse.data.data);
                                                        alert('✅ Order sent to kitchen');
                                                    } catch (error) {
                                                        console.error('Send to kitchen error:', error);
                                                        alert(
                                                            error.response?.data?.error ||
                                                                'Failed to send order to kitchen'
                                                        );
                                                    }
                                                }}
                                                className="btn btn-secondary btn-block"
                                            >
                                                🚚 Send to Kitchen
                                            </button>
                                        )}
                                    {selectedTable.current_order.status === 'ready' && (
                                        <button
                                            onClick={async () => {
                                                try {
                                                    await api.patch(
                                                        `/restaurant/orders/${selectedTable.current_order.id}/status`,
                                                        { status: 'served' }
                                                    );
                                                    await fetchTables();
                                                    const tableResponse = await api.get(
                                                        `/restaurant/tables/${selectedTable.id}`
                                                    );
                                                    setSelectedTable(tableResponse.data.data);
                                                    alert('✅ Order taken from kitchen');
                                                } catch (error) {
                                                    console.error('Mark served error:', error);
                                                    alert(
                                                        error.response?.data?.error ||
                                                            'Failed to mark order as served'
                                                    );
                                                }
                                            }}
                                            className="btn btn-success btn-block"
                                        >
                                            ✅ Order Taken
                                        </button>
                                    )}
                                    <button
                                        onClick={() => closeAndSendToCashier(selectedTable.id)}
                                        className="btn btn-primary btn-block"
                                    >
                                        📋 Close &amp; Send Bill to Cashier
                                    </button>
                                </div>
                            )
                        ) : (
                            <div className="view-only-message">
                                <p>👁️ View Only - Only waiters can modify this table</p>
                                {user?.role === 'cashier' && (
                                    <p className="hint">Go to Cashier Station → Table Billing to process payment</p>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SharedTableView;
