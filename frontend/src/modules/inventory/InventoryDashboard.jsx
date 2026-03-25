import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const InventoryDashboard = () => {
    const [products, setProducts] = useState([]);
    const [lowStockOnly, setLowStockOnly] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchProducts();
    }, [lowStockOnly]);

    const fetchProducts = async () => {
        try {
            const url = lowStockOnly ? '/inventory/products?low_stock=true' : '/inventory/products';
            const response = await api.get(url);
            setProducts(response.data.data);
        } catch (error) {
            console.error('Failed to fetch inventory:', error);
        }
    };

    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Inventory Management</h1>
                <div></div>
            </header>

            <div className="container" style={{ paddingTop: '2rem' }}>
                <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2>Products</h2>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input
                                type="checkbox"
                                checked={lowStockOnly}
                                onChange={(e) => setLowStockOnly(e.target.checked)}
                            />
                            <span>Low Stock Only</span>
                        </label>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>SKU</th>
                                <th>Category</th>
                                <th>Stock</th>
                                <th>Unit</th>
                                <th>Price</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((product) => (
                                <tr key={product.id}>
                                    <td>{product.name}</td>
                                    <td>{product.sku}</td>
                                    <td>{product.category}</td>
                                    <td style={{ fontWeight: 600 }}>{product.stock_quantity}</td>
                                    <td>{product.unit}</td>
                                    <td>${product.price.toFixed(2)}</td>
                                    <td>
                                        {product.stock_quantity <= product.reorder_level ? (
                                            <span className="badge badge-warning">Low Stock</span>
                                        ) : (
                                            <span className="badge badge-success">In Stock</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default InventoryDashboard;
