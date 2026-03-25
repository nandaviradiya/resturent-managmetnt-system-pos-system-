import React from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import './Dashboard.css';

const Dashboard = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const modules = [
        {
            id: 'restaurant',
            title: 'Restaurant POS',
            description: 'Table management, orders, and dining service',
            icon: '🍽️',
            path: '/restaurant',
            color: '#3b82f6',
            roles: ['admin', 'manager', 'waiter', 'cashier', 'cook']
        },
        {
            id: 'kitchen',
            title: 'Kitchen Display',
            description: 'Cook view for incoming restaurant orders',
            icon: '👨‍🍳',
            path: '/kitchen',
            color: '#f97316',
            roles: ['admin', 'manager', 'cook']
        },
        {
            id: 'retail',
            title: 'Cashier Station',
            description: 'Retail checkout and table billing',
            icon: '🛒',
            path: '/retail',
            color: '#10b981',
            roles: ['admin', 'manager', 'cashier']
        },
        {
            id: 'reports',
            title: 'Reports',
            description: 'Sales, inventory, and analytics',
            icon: '📊',
            path: '/reports',
            color: '#ec4899',
            roles: ['admin', 'manager']
        },
        {
            id: 'profits',
            title: 'Profit Dashboard',
            description: 'Daily, monthly, and yearly profit tracking',
            icon: '💰',
            path: '/profits',
            color: '#14b8a6',
            roles: ['admin', 'manager', 'cashier']
        }
    ];

    const availableModules = modules.filter(module =>
        module.roles.includes(user?.role)
    );

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <div className="header-content">
                    <div>
                        <h1>POS System</h1>
                        <p className="text-secondary">Welcome back, {user?.full_name}</p>
                    </div>
                    <div className="header-actions">
                        <span className="badge badge-info">{user?.role}</span>
                        <button onClick={handleLogout} className="btn btn-outline">
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <main className="dashboard-main">
                <div className="container">
                    <h2 className="section-title">Select Module</h2>
                    <div className="modules-grid">
                        {availableModules.map((module) => (
                            <div
                                key={module.id}
                                className="module-card"
                                onClick={() => navigate(module.path)}
                                style={{ borderTopColor: module.color }}
                            >
                                <div className="module-icon" style={{ backgroundColor: module.color + '20' }}>
                                    <span style={{ fontSize: '3rem' }}>{module.icon}</span>
                                </div>
                                <h3>{module.title}</h3>
                                <p className="text-secondary">{module.description}</p>
                                <div className="module-arrow">→</div>
                            </div>
                        ))}
                    </div>

                </div>
            </main>
        </div>
    );
};

export default Dashboard;
