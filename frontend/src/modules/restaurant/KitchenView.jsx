import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';
import './SharedTableView.css';
import './KitchenView.css';

const KitchenView = () => {
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { user } = useAuthStore();

    useEffect(() => {
        fetchTables();
        const interval = setInterval(fetchTables, 5000);
        return () => clearInterval(interval);
    }, []);

    const fetchTables = async () => {
        try {
            setError('');
            const response = await api.get('/restaurant/tables');
            setTables(response.data.data || []);
            setLoading(false);
        } catch (err) {
            console.error('Failed to fetch kitchen orders:', err);
            setError(err.response?.data?.error || 'Failed to load kitchen orders');
            setLoading(false);
        }
    };

    const updateOrderStatus = async (orderId, newStatus) => {
        try {
            await api.patch(`/restaurant/orders/${orderId}/status`, { status: newStatus });
            await fetchTables();
        } catch (err) {
            console.error('Failed to update kitchen order:', err);
            alert(err.response?.data?.error || 'Failed to update order');
        }
    };

    const getStatusLabel = (status) => {
        if (status === 'pending') return 'Waiting to Send';
        if (status === 'preparing') return 'In Kitchen';
        if (status === 'ready') return 'Ready (Pickup)';
        return status;
    };

    const formatCreatedAt = (createdAt) => {
        if (!createdAt) return '';
        // created_at is sqlite datetime string: "YYYY-MM-DD HH:mm:ss"
        const d = new Date(createdAt.replace(' ', 'T') + 'Z');
        if (Number.isNaN(d.getTime())) return createdAt;
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) {
        return <div className="loading">Loading kitchen orders...</div>;
    }

    return (
        <div className="shared-table-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Kitchen Display</h1>
                <div className="header-info">
                    <span className="badge badge-info">{user?.role}</span>
                </div>
            </header>

            <div className="kitchen-content">
                <div className="kitchen-panel">
                    <div className="kitchen-panel-header">
                        <div>
                            <h2>Kitchen Tables</h2>
                            <div className="kitchen-subtitle">All tables with their current kitchen status (auto-refresh 5s)</div>
                        </div>
                        <button onClick={fetchTables} className="btn btn-outline">↻ Refresh</button>
                    </div>

                    {error && (
                        <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
                            {error}
                        </div>
                    )}

                    {tables.length === 0 ? (
                        <p className="text-secondary">No tables configured.</p>
                    ) : (
                        <div className="kitchen-orders-grid">
                            {tables.map((table) => {
                                const order = table.current_order || null;
                                const status = order?.status || null;
                                return (
                                <div
                                    key={table.id}
                                    className={`kitchen-order-card ${status === 'preparing' ? 'preparing' : ''}`}
                                >
                                    <div className="kitchen-order-header">
                                        <div>
                                            <div className="kitchen-order-title">
                                                Table {table.table_number}
                                            </div>
                                            <div className="kitchen-order-meta">
                                                {order
                                                    ? `${order.order_number}${
                                                          order.created_at
                                                              ? ` • ${formatCreatedAt(order.created_at)}`
                                                              : ''
                                                      }`
                                                    : 'No active order'}
                                            </div>
                                        </div>
                                        <span className="badge badge-info">
                                            {status ? getStatusLabel(status) : 'Idle'}
                                        </span>
                                    </div>

                                    <div className="kitchen-items">
                                        {order && order.items && order.items.length > 0 ? (
                                            order.items.map((item) => (
                                                <div key={item.id} className="kitchen-item-row">
                                                    <div className="kitchen-item-name">{item.product_name}</div>
                                                    <div className="kitchen-item-qty">x{item.quantity}</div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-secondary">No items</div>
                                        )}
                                    </div>

                                    <div className="kitchen-actions">
                                        {order && status === 'preparing' && (
                                            <button
                                                className="btn btn-secondary btn-block"
                                                onClick={() => updateOrderStatus(order.id, 'ready')}
                                            >
                                                Mark Ready for Waiter
                                            </button>
                                        )}
                                        {order && status === 'ready' && (
                                            <div className="text-secondary text-center">
                                                ✅ Ready. Waiting for waiter to take.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default KitchenView;

