import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import './TableLayout.css';

const TableLayout = () => {
    const [tables, setTables] = useState([]);
    const [selectedTable, setSelectedTable] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetchTables();
        fetchProducts();
    }, []);

    const fetchTables = async () => {
        try {
            const response = await api.get('/restaurant/tables');
            setTables(response.data.data);
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch tables:', error);
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await api.get('/retail/products');
            setProducts(response.data.data.filter(p => p.category === 'Food' || p.category === 'Beverage'));
        } catch (error) {
            console.error('Failed to fetch products:', error);
        }
    };

    const openTable = async (tableId) => {
        try {
            await api.post(`/restaurant/tables/${tableId}/open`, { guests: 2 });
            fetchTables();
            const response = await api.get(`/restaurant/tables/${tableId}`);
            setSelectedTable(response.data.data);
        } catch (error) {
            alert('Failed to open table');
        }
    };

    const addItem = async (productId) => {
        if (!selectedTable?.current_order_id) return;

        try {
            await api.post(`/restaurant/orders/${selectedTable.current_order_id}/items`, {
                product_id: productId,
                quantity: 1
            });
            const response = await api.get(`/restaurant/tables/${selectedTable.id}`);
            setSelectedTable(response.data.data);
        } catch (error) {
            alert('Failed to add item');
        }
    };

    const closeTable = async () => {
        if (!selectedTable) return;

        const confirmed = window.confirm(
            `Send bill for Table ${selectedTable.table_number} to cashier?\nTotal: ₹${selectedTable.current_order?.total?.toFixed(2)}\n\nThe cashier will process the payment and free up the table.`
        );
        if (!confirmed) return;

        try {
            // Mark order as ready for payment (send to cashier)
            await api.post(`/restaurant/tables/${selectedTable.id}/ready-for-payment`);
            
            // Change table status to available
            await api.patch(`/restaurant/tables/${selectedTable.id}/status`, {
                status: 'available'
            });
            
            setSelectedTable(null);
            fetchTables();
            alert('✅ Bill sent to cashier and table marked as available!');
        } catch (error) {
            console.error('Close table error:', error);
            alert(error.response?.data?.error || 'Failed to close table');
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

    if (loading) {
        return <div className="loading">Loading...</div>;
    }

    return (
        <div className="table-layout-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Restaurant Tables</h1>
                <div></div>
            </header>

            <div className="table-layout-content">
                <div className="tables-section">
                    <h2>Tables</h2>
                    <div className="tables-grid">
                        {tables.map((table) => (
                            <div
                                key={table.id}
                                className={`table-card ${table.id === selectedTable?.id ? 'selected' : ''}`}
                                onClick={() => {
                                    if (table.status === 'available') {
                                        openTable(table.id);
                                    } else if (table.current_order_id) {
                                        api.get(`/restaurant/tables/${table.id}`).then(res => {
                                            setSelectedTable(res.data.data);
                                        });
                                    }
                                }}
                                style={{ borderColor: getStatusColor(table.status) }}
                            >
                                <div className="table-number">{table.table_number}</div>
                                <div className="table-capacity">👥 {table.capacity}</div>
                                <div className="table-status" style={{ color: getStatusColor(table.status) }}>
                                    {table.status}
                                </div>
                                {table.current_order_id && (
                                    <div className="table-total">
                                        ${tables.find(t => t.id === table.id)?.current_order?.total?.toFixed(2) || '0.00'}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {selectedTable && selectedTable.current_order && (
                    <div className="order-section">
                        <div className="order-header">
                            <h2>Table {selectedTable.table_number}</h2>
                            <span className="badge badge-info">{selectedTable.current_order.order_number}</span>
                        </div>

                        <div className="order-items">
                            <h3>Order Items</h3>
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
                                                <td>${item.unit_price.toFixed(2)}</td>
                                                <td>${item.subtotal.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-secondary">No items yet</p>
                            )}
                        </div>

                        <div className="add-items-section">
                            <h3>Add Items</h3>
                            <div className="products-grid">
                                {products.slice(0, 8).map((product) => (
                                    <button
                                        key={product.id}
                                        onClick={() => addItem(product.id)}
                                        className="product-btn"
                                    >
                                        <div className="product-name">{product.name}</div>
                                        <div className="product-price">${product.price.toFixed(2)}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="order-summary">
                            <div className="summary-row">
                                <span>Subtotal:</span>
                                <span>${selectedTable.current_order.subtotal?.toFixed(2)}</span>
                            </div>
                            <div className="summary-row">
                                <span>Tax:</span>
                                <span>${selectedTable.current_order.tax?.toFixed(2)}</span>
                            </div>
                            <div className="summary-row total">
                                <span>Total:</span>
                                <span>${selectedTable.current_order.total?.toFixed(2)}</span>
                            </div>
                        </div>

                        <div className="order-actions">
                            <button onClick={closeTable} className="btn btn-primary btn-block">
                                Close Table & Pay
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TableLayout;
