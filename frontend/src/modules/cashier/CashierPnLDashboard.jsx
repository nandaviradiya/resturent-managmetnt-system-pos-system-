import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { formatCurrency } from '../../utils/currency';
import './CashierPnLDashboard.css';

const CashierPnLDashboard = () => {
    const [dailyProfit, setDailyProfit] = useState(null);
    const [loading, setLoading] = useState(false);
    const [period, setPeriod] = useState('today');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem('user'));
    const canViewProfit = user?.role && ['admin', 'manager', 'cashier'].includes(user.role.toLowerCase());

    useEffect(() => {
        if (!canViewProfit) {
            alert('Access denied. Cashiers, managers, and admins only.');
            navigate('/dashboard');
            return;
        }
        fetchProfitData();
    }, [period, startDate, endDate]);

    const fetchProfitData = async () => {
        try {
            setLoading(true);
            
            let start = startDate;
            let end = endDate;

            if (!start || !end) {
                const today = new Date();
                if (period === 'today') {
                    start = today.toISOString().split('T')[0];
                    end = start;
                } else if (period === 'week') {
                    start = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                    end = today.toISOString().split('T')[0];
                } else if (period === 'month') {
                    start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
                    end = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
                }
            }

            const response = await api.get(`/reports/pnl?start_date=${start}&end_date=${end}`);
            
            if (response.data.success && response.data.data) {
                setDailyProfit(response.data.data);
            }
        } catch (error) {
            console.error('Failed to fetch profit data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePeriodChange = (newPeriod) => {
        setPeriod(newPeriod);
        setStartDate('');
        setEndDate('');
    };

    const handleCustomDateRange = () => {
        if (startDate && endDate) {
            fetchProfitData();
        }
    };

    if (!canViewProfit) {
        return null;
    }

    return (
        <div className="cashier-pnl-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>💰 Daily Profit Dashboard</h1>
                <div></div>
            </header>

            <div style={{ 
                marginBottom: '2rem', 
                padding: '1rem', 
                background: '#f9fafb',
                borderRadius: '8px'
            }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <label><strong>View Period:</strong></label>
                    <button className={`btn ${period === 'today' ? 'btn-primary' : 'btn-outline'}`} onClick={() => handlePeriodChange('today')}>Today</button>
                    <button className={`btn ${period === 'week' ? 'btn-primary' : 'btn-outline'}`} onClick={() => handlePeriodChange('week')}>This Week</button>
                    <button className={`btn ${period === 'month' ? 'btn-primary' : 'btn-outline'}`} onClick={() => handlePeriodChange('month')}>This Month</button>
                    
                    <span style={{ margin: '0 1rem' }}>|</span>
                    
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #d1d5db' }} />
                    <span>to</span>
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #d1d5db' }} />
                    <button className="btn btn-secondary" onClick={handleCustomDateRange} disabled={!startDate || !endDate}>Apply</button>
                    
                    <button className="btn btn-outline" onClick={fetchProfitData} disabled={loading} style={{ marginLeft: 'auto' }}>🔄 Refresh</button>
                </div>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}><p>Loading...</p></div>
            ) : dailyProfit && dailyProfit.totals ? (
                <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                        <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', opacity: 0.9 }}>💵 Total Revenue</h3>
                            <div style={{ fontSize: '2rem', fontWeight: 700 }}>₹{(dailyProfit.totals.total_revenue || 0).toFixed(2)}</div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.5rem' }}>From {dailyProfit.totals.total_orders || 0} orders</div>
                        </div>

                        <div style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', opacity: 0.9 }}>📉 Cost of Goods</h3>
                            <div style={{ fontSize: '2rem', fontWeight: 700 }}>₹{(dailyProfit.totals.total_cost || 0).toFixed(2)}</div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.5rem' }}>Direct costs only</div>
                        </div>

                        <div style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', opacity: 0.9 }}>📈 Gross Profit</h3>
                            <div style={{ fontSize: '2rem', fontWeight: 700 }}>₹{(dailyProfit.totals.gross_profit || 0).toFixed(2)}</div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.5rem' }}>{dailyProfit.totals.total_revenue > 0 ? ((dailyProfit.totals.gross_profit / dailyProfit.totals.total_revenue) * 100).toFixed(1) : 0}% margin</div>
                        </div>

                        <div style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', opacity: 0.9 }}>💎 Net Profit</h3>
                            <div style={{ fontSize: '2rem', fontWeight: 700 }}>₹{(dailyProfit.totals.net_profit || 0).toFixed(2)}</div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.5rem' }}>After all costs</div>
                        </div>
                    </div>

                    {dailyProfit.totals.total_revenue > 0 && (
                        <div style={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>📊 Profit Margin Analysis</h3>
                                <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>{((dailyProfit.totals.net_profit / dailyProfit.totals.total_revenue) * 100).toFixed(2)}%</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>Average per Order</div>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>₹{(dailyProfit.totals.total_revenue / (dailyProfit.totals.total_orders || 1)).toFixed(2)}</div>
                            </div>
                        </div>
                    )}

                    <div style={{ background: 'white', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '2rem' }}>
                        <h3 style={{ marginBottom: '1rem', color: '#1e40af' }}>📅 Daily Breakdown</h3>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Date</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Revenue</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>COGS</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Gross Profit</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Net Profit</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'center' }}>Orders</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Margin</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dailyProfit.daily_profits?.map((day, index) => (
                                        <tr key={index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                            <td style={{ padding: '0.75rem', fontWeight: 500 }}>{day.date}</td>
                                            <td style={{ padding: '0.75rem', textAlign: 'right', color: '#2563eb', fontWeight: 600 }}>₹{(day.total_revenue || 0).toFixed(2)}</td>
                                            <td style={{ padding: '0.75rem', textAlign: 'right', color: '#dc2626' }}>₹{(day.total_cost_of_goods || 0).toFixed(2)}</td>
                                            <td style={{ padding: '0.75rem', textAlign: 'right', color: day.gross_profit >= 0 ? '#16a34a' : '#dc2626', fontWeight: 600 }}>₹{(day.gross_profit || 0).toFixed(2)}</td>
                                            <td style={{ padding: '0.75rem', textAlign: 'right', color: day.net_profit >= 0 ? '#16a34a' : '#dc2626', fontWeight: 600 }}>₹{(day.net_profit || 0).toFixed(2)}</td>
                                            <td style={{ padding: '0.75rem', textAlign: 'center' }}>{day.total_orders}</td>
                                            <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: 600, color: ((day.gross_profit / (day.total_revenue || 1)) * 100) >= 20 ? '#16a34a' : '#f59e0b' }}>{((day.gross_profit / (day.total_revenue || 1)) * 100).toFixed(1)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
                        <div style={{ background: '#eff6ff', padding: '1.5rem', borderRadius: '8px', borderLeft: '4px solid #2563eb' }}>
                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Average Daily Revenue</div>
                            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#2563eb' }}>{formatCurrency(dailyProfit.totals.total_revenue / (dailyProfit.daily_profits?.length || 1))}</div>
                        </div>
                        <div style={{ background: '#f0fdf4', padding: '1.5rem', borderRadius: '8px', borderLeft: '4px solid #16a34a' }}>
                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Average Daily Profit</div>
                            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#16a34a' }}>{formatCurrency(dailyProfit.totals.net_profit / (dailyProfit.daily_profits?.length || 1))}</div>
                        </div>
                        <div style={{ background: '#fffbeb', padding: '1.5rem', borderRadius: '8px', borderLeft: '4px solid #f59e0b' }}>
                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Average Order Value</div>
                            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f59e0b' }}>{formatCurrency(dailyProfit.totals.total_revenue / (dailyProfit.totals.total_orders || 1))}</div>
                        </div>
                        <div style={{ background: '#f5f3ff', padding: '1.5rem', borderRadius: '8px', borderLeft: '4px solid #8b5cf6' }}>
                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Days in Period</div>
                            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#8b5cf6' }}>{dailyProfit.daily_profits?.length || 0} days</div>
                        </div>
                    </div>
                </>
            ) : (
                <div style={{ textAlign: 'center', padding: '3rem' }}><p style={{ fontSize: '1.1rem', color: '#6b7280' }}>No profit data available for this period</p></div>
            )}
        </div>
    );
};

export default CashierPnLDashboard;
