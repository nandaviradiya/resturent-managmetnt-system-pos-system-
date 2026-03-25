import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';
import './MenuManagement.css';

const MenuManagement = () => {
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        sku: '',
        barcode: '',
        category: 'Food',
        price: '',
        cost: '',
        stock_quantity: '',
        unit: 'pcs',
        is_weight_based: false,
        reorder_level: '10'
    });
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const { user } = useAuthStore();
    const navigate = useNavigate();

    const canEdit = ['admin', 'manager'].includes(user?.role);

    useEffect(() => {
        fetchMenuItems();
    }, []);

    const fetchMenuItems = async () => {
        try {
            setLoading(true);
            const response = await api.get('/inventory/menu-items');
            setMenuItems(response.data.data);
        } catch (error) {
            console.error('Failed to fetch menu items:', error);
            alert('Failed to load menu items');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            const payload = {
                ...formData,
                price: parseFloat(formData.price),
                cost: parseFloat(formData.cost) || 0,
                stock_quantity: parseFloat(formData.stock_quantity) || 0,
                reorder_level: parseInt(formData.reorder_level) || 10,
                is_weight_based: formData.is_weight_based ? 1 : 0
            };

            if (editingItem) {
                // Update existing item
                await api.put(`/inventory/products/${editingItem.id}`, payload);
                alert('Menu item updated successfully!');
            } else {
                // Create new item
                await api.post('/inventory/products', payload);
                alert('Menu item added successfully!');
            }

            // Reset form
            setFormData({
                name: '',
                sku: '',
                barcode: '',
                category: 'Food',
                price: '',
                cost: '',
                stock_quantity: '',
                unit: 'pcs',
                is_weight_based: false,
                reorder_level: '10'
            });
            setEditingItem(null);
            setShowForm(false);
            
            // Refresh menu items
            fetchMenuItems();
        } catch (error) {
            console.error('Save error:', error);
            alert(error.response?.data?.error || 'Failed to save menu item');
        }
    };

    const handleEdit = (item) => {
        setEditingItem(item);
        setFormData({
            name: item.name,
            sku: item.sku,
            barcode: item.barcode || '',
            category: item.category,
            price: item.price.toString(),
            cost: item.cost.toString(),
            stock_quantity: item.stock_quantity.toString(),
            unit: item.unit,
            is_weight_based: item.is_weight_based === 1,
            reorder_level: item.reorder_level.toString()
        });
        setShowForm(true);
    };

    const handleDelete = async (itemId, itemName) => {
        if (!window.confirm(`Are you sure you want to delete "${itemName}"?`)) {
            return;
        }

        try {
            await api.delete(`/inventory/products/${itemId}`);
            alert('Menu item deleted successfully!');
            fetchMenuItems();
        } catch (error) {
            console.error('Delete error:', error);
            alert(error.response?.data?.error || 'Failed to delete menu item');
        }
    };

    const handleCancel = () => {
        setFormData({
            name: '',
            sku: '',
            barcode: '',
            category: 'Food',
            price: '',
            cost: '',
            stock_quantity: '',
            unit: 'pcs',
            is_weight_based: false,
            reorder_level: '10'
        });
        setEditingItem(null);
        setShowForm(false);
    };

    const filteredItems = menuItems.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             item.sku.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const categories = ['All', 'Food', 'Beverage'];

    if (loading) {
        return <div className="loading">Loading menu items...</div>;
    }

    return (
        <div className="menu-management-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Menu Management</h1>
                <div className="header-info">
                    <span className={`badge ${user?.role === 'admin' ? 'badge-danger' : 'badge-warning'}`}>
                        {user?.role}
                    </span>
                </div>
            </header>

            <div className="menu-management-content">
                <div className="controls-section">
                    <div className="filters">
                        <input
                            type="text"
                            placeholder="Search menu items..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="filter-select"
                        >
                            {categories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    {canEdit && (
                        <button 
                            onClick={() => setShowForm(!showForm)}
                            className="btn btn-primary"
                        >
                            {showForm ? 'Cancel' : '➕ Add New Item'}
                        </button>
                    )}
                </div>

                {showForm && canEdit && (
                    <div className="form-section">
                        <h2>{editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}</h2>
                        <form onSubmit={handleSubmit} className="menu-form">
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Name *</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>SKU *</label>
                                    <input
                                        type="text"
                                        value={formData.sku}
                                        onChange={(e) => setFormData({...formData, sku: e.target.value})}
                                        required
                                        disabled={!!editingItem} // Disable SKU editing for existing items
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Barcode</label>
                                    <input
                                        type="text"
                                        value={formData.barcode}
                                        onChange={(e) => setFormData({...formData, barcode: e.target.value})}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Category *</label>
                                    <select
                                        value={formData.category}
                                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                                        required
                                    >
                                        <option value="Food">Food</option>
                                        <option value="Beverage">Beverage</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Price (₹) *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.price}
                                        onChange={(e) => setFormData({...formData, price: e.target.value})}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Cost (₹)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.cost}
                                        onChange={(e) => setFormData({...formData, cost: e.target.value})}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Stock Quantity</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        value={formData.stock_quantity}
                                        onChange={(e) => setFormData({...formData, stock_quantity: e.target.value})}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Unit</label>
                                    <select
                                        value={formData.unit}
                                        onChange={(e) => setFormData({...formData, unit: e.target.value})}
                                    >
                                        <option value="pcs">pcs</option>
                                        <option value="kg">kg</option>
                                        <option value="litre">litre</option>
                                        <option value="gram">gram</option>
                                    </select>
                                </div>

                                <div className="form-group checkbox-group">
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={formData.is_weight_based}
                                            onChange={(e) => setFormData({...formData, is_weight_based: e.target.checked})}
                                        />
                                        Weight Based Item
                                    </label>
                                </div>

                                <div className="form-group">
                                    <label>Reorder Level</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.reorder_level}
                                        onChange={(e) => setFormData({...formData, reorder_level: e.target.value})}
                                    />
                                </div>
                            </div>

                            <div className="form-actions">
                                <button type="button" onClick={handleCancel} className="btn btn-outline">
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    {editingItem ? 'Update Item' : 'Add Item'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                <div className="menu-items-section">
                    <h2>Menu Items ({filteredItems.length})</h2>
                    
                    <div className="menu-items-grid">
                        {filteredItems.map(item => (
                            <div key={item.id} className="menu-item-card">
                                <div className="item-header">
                                    <h3>{item.name}</h3>
                                    <span className={`category-badge ${item.category.toLowerCase()}`}>
                                        {item.category}
                                    </span>
                                </div>
                                
                                <div className="item-details">
                                    <div className="detail-row">
                                        <span className="label">SKU:</span>
                                        <span className="value">{item.sku}</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="label">Price:</span>
                                        <span className="value price">₹{item.price.toFixed(2)}</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="label">Stock:</span>
                                        <span className={`value ${item.stock_quantity <= item.reorder_level ? 'low-stock' : ''}`}>
                                            {item.stock_quantity} {item.unit}
                                        </span>
                                    </div>
                                    {item.barcode && (
                                        <div className="detail-row">
                                            <span className="label">Barcode:</span>
                                            <span className="value">{item.barcode}</span>
                                        </div>
                                    )}
                                </div>

                                {canEdit && (
                                    <div className="item-actions">
                                        <button 
                                            onClick={() => handleEdit(item)}
                                            className="btn btn-small btn-outline"
                                        >
                                            ✏️ Edit
                                        </button>
                                        <button 
                                            onClick={() => handleDelete(item.id, item.name)}
                                            className="btn btn-small btn-danger"
                                        >
                                            🗑️ Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {filteredItems.length === 0 && (
                        <div className="empty-state">
                            <p>No menu items found</p>
                            {searchQuery && <p>Try adjusting your search criteria</p>}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MenuManagement;