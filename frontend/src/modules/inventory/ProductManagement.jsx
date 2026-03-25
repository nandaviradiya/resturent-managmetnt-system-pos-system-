import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';
import './ProductManagement.css';

const ProductManagement = () => {
    const [products, setProducts] = useState([]);
    const [editingProduct, setEditingProduct] = useState(null);
    const [newPrice, setNewPrice] = useState('');
    const { user } = useAuthStore();
    const navigate = useNavigate();

    const canEditPrices = user?.role === 'admin' || user?.role === 'manager';

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const response = await api.get('/retail/products');
            setProducts(response.data.data);
        } catch (error) {
            console.error('Failed to fetch products:', error);
        }
    };

    const startEdit = (product) => {
        if (!canEditPrices) {
            alert('Only Admin and Manager can edit prices');
            return;
        }
        setEditingProduct(product);
        setNewPrice(product.price.toString());
    };

    const cancelEdit = () => {
        setEditingProduct(null);
        setNewPrice('');
    };

    const savePrice = async () => {
        if (!editingProduct) return;

        const price = parseFloat(newPrice);
        if (isNaN(price) || price <= 0) {
            alert('Please enter a valid price');
            return;
        }

        try {
            await api.put(`/inventory/products/${editingProduct.id}`, {
                price: price
            });

            alert('Price updated successfully!');
            setEditingProduct(null);
            setNewPrice('');
            fetchProducts();
        } catch (error) {
            alert('Failed to update price: ' + (error.response?.data?.error || 'Unknown error'));
        }
    };

    return (
        <div className="product-management-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Product Price Management</h1>
                <span className={`badge ${user?.role === 'admin' ? 'badge-danger' : 'badge-warning'}`}>
                    {user?.role}
                </span>
            </header>

            <div className="container">
                {!canEditPrices && (
                    <div className="alert alert-warning">
                        ⚠️ You can only view prices. Only Admin and Manager can edit prices.
                    </div>
                )}

                <div className="card">
                    <h2>Food & Beverage Menu</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>SKU</th>
                                <th>Category</th>
                                <th>Current Price</th>
                                <th>Stock</th>
                                {canEditPrices && <th>Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((product) => (
                                <tr key={product.id}>
                                    <td>{product.name}</td>
                                    <td>{product.sku}</td>
                                    <td>
                                        <span className={`badge badge-${product.category === 'Food' ? 'success' : 'info'}`}>
                                            {product.category}
                                        </span>
                                    </td>
                                    <td>
                                        {editingProduct?.id === product.id ? (
                                            <input
                                                type="number"
                                                step="0.01"
                                                value={newPrice}
                                                onChange={(e) => setNewPrice(e.target.value)}
                                                className="price-input"
                                                autoFocus
                                            />
                                        ) : (
                                            <span className="price-display">₹{product.price.toFixed(2)}</span>
                                        )}
                                    </td>
                                    <td>{product.stock_quantity}</td>
                                    {canEditPrices && (
                                        <td>
                                            {editingProduct?.id === product.id ? (
                                                <div className="edit-actions">
                                                    <button onClick={savePrice} className="btn btn-sm btn-success">
                                                        ✓ Save
                                                    </button>
                                                    <button onClick={cancelEdit} className="btn btn-sm btn-outline">
                                                        ✕ Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <button onClick={() => startEdit(product)} className="btn btn-sm btn-primary">
                                                    ✏️ Edit Price
                                                </button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ProductManagement;
