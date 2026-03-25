import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';

const ReportsPage = () => {
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [pnlData, setPnlData] = useState(null);
    const [graphLoading, setGraphLoading] = useState(''); // 'bar' | 'line' | ''
    const navigate = useNavigate();
    const { user, checkAuth } = useAuthStore();

    useEffect(() => {
        // Ensure we have the latest user data including role
        checkAuth();
    }, []);

    const canViewProfit = user?.role && ['admin', 'manager', 'cashier'].includes(user.role.toLowerCase());

    const generateReport = async () => {
        setLoading(true);
        try {
            // Build query parameters
            const params = new URLSearchParams();
            if (startDate) params.append('start_date', startDate);
            if (endDate) params.append('end_date', endDate);
            
            const queryString = params.toString();
            const url = `/reports/sales${queryString ? '?' + queryString : ''}`;
            
            const response = await api.get(url);
            setReportData(response.data.data);
            
            // Also fetch P&L data for the same period (profit view)
            if (canViewProfit) {
                const pnlUrl = `/reports/pnl${queryString ? '?' + queryString : ''}`;
                const pnlResponse = await api.get(pnlUrl);
                setPnlData(pnlResponse.data.data);
            }
        } catch (error) {
            alert('Failed to generate report');
        } finally {
            setLoading(false);
        }
    };

    const exportReport = async (format) => {
        try {
            const params = new URLSearchParams();
            if (startDate) params.append('start_date', startDate);
            if (endDate) params.append('end_date', endDate);
            const queryString = params.toString();

            const response = await api.get(`/reports/export/sales${queryString ? '?' + queryString : ''}`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `sales_report.${format}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            alert('Failed to export report');
        }
    };

    const downloadGraph = async (type) => {
        setGraphLoading(type);
        try {
            const params = new URLSearchParams();
            if (startDate) params.append('start_date', startDate);
            if (endDate) params.append('end_date', endDate);
            const queryString = params.toString();

            const response = await api.get(
                `/reports/graph/${type}${queryString ? '?' + queryString : ''}`,
                { responseType: 'blob', timeout: 60000 }
            );

            // Validate we actually got a PNG back (not a JSON error blob)
            if (response.data.type && response.data.type.includes('json')) {
                const text = await response.data.text();
                const parsed = JSON.parse(text);
                throw new Error(parsed.error || 'Unknown error');
            }

            const blobUrl = window.URL.createObjectURL(
                new Blob([response.data], { type: 'image/png' })
            );
            const label = startDate && endDate ? `${startDate}_to_${endDate}` : 'all_time';
            const link = document.createElement('a');
            link.href = blobUrl;
            link.setAttribute('download', `sales_${type}_graph_${label}.png`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(blobUrl);
        } catch (error) {
            // If the error response is a blob, decode it to readable text
            let msg = error.message || 'Unknown error';
            if (error.response?.data instanceof Blob) {
                try {
                    const text = await error.response.data.text();
                    const parsed = JSON.parse(text);
                    msg = parsed.error || text;
                } catch (_) { /* use original msg */ }
            }
            alert(`❌ Graph generation failed:\n${msg}\n\nMake sure the backend server is running and Python + matplotlib are installed.`);
        } finally {
            setGraphLoading('');
        }
    };

    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Reports & Analytics</h1>
                <div></div>
            </header>

            <div className="container" style={{ paddingTop: '2rem' }}>
                <div className="card">
                    <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                        gap: '1rem',
                        marginBottom: '2rem' 
                    }}>
                        <div>
                            <label>Quick Filter</label>
                            <select 
                                onChange={(e) => {
                                    const today = new Date();
                                    let start = '';
                                    let end = '';
                                    
                                    if (e.target.value === 'today') {
                                        start = today.toISOString().split('T')[0];
                                        end = start;
                                    } else if (e.target.value === 'this-month') {
                                        // First day of current month
                                        start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
                                        // Last day of current month
                                        end = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
                                    } else if (e.target.value === 'last-month') {
                                        // First day of last month
                                        start = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString().split('T')[0];
                                        // Last day of last month
                                        end = new Date(today.getFullYear(), today.getMonth(), 0).toISOString().split('T')[0];
                                    } else if (e.target.value === 'last-7-days') {
                                        end = today.toISOString().split('T')[0];
                                        start = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                                    } else if (e.target.value === 'last-30-days') {
                                        end = today.toISOString().split('T')[0];
                                        start = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                                    }
                                    
                                    setStartDate(start);
                                    setEndDate(end);
                                }}
                                defaultValue=""
                            >
                                <option value="">Custom Range</option>
                                <option value="today">Today</option>
                                <option value="this-month">This Month</option>
                                <option value="last-month">Last Month</option>
                                <option value="last-7-days">Last 7 Days</option>
                                <option value="last-30-days">Last 30 Days</option>
                            </select>
                        </div>
                        <div>
                            <label>Start Date</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div>
                            <label>End Date</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                        <button onClick={generateReport} className="btn btn-primary" disabled={loading}>
                            {loading ? 'Generating...' : '📊 Generate Report'}
                        </button>
                        {reportData && (
                            <>
                                <button onClick={() => exportReport('csv')} className="btn btn-secondary">
                                    ⬇️ Export CSV
                                </button>
                                <button
                                    onClick={() => downloadGraph('bar')}
                                    className="btn btn-secondary"
                                    disabled={graphLoading === 'bar'}
                                    style={{ background: '#3b82f6', color: 'white', border: 'none' }}
                                >
                                    {graphLoading === 'bar' ? '⏳ Generating...' : '📊 Download Bar Graph'}
                                </button>
                                <button
                                    onClick={() => downloadGraph('line')}
                                    className="btn btn-secondary"
                                    disabled={graphLoading === 'line'}
                                    style={{ background: '#10b981', color: 'white', border: 'none' }}
                                >
                                    {graphLoading === 'line' ? '⏳ Generating...' : '📈 Download Line Graph'}
                                </button>
                            </>
                        )}
                    </div>

                    {reportData && (
                        <div>
                            <h3>Sales Summary</h3>
                            <div className="grid" style={{ 
                                marginBottom: '2rem', 
                                gridTemplateColumns: canViewProfit ? 'repeat(6, 1fr)' : 'repeat(5, 1fr)'
                            }}>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#2563eb' }}>
                                        {reportData.summary?.total_orders || 0}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Orders</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#10b981' }}>
                                        ₹{reportData.summary?.total_sales?.toFixed(2) || '0.00'}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Sales</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>
                                        ₹{reportData.summary?.restaurant_sales?.toFixed(2) || '0.00'}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Restaurant</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#8b5cf6' }}>
                                        ₹{reportData.summary?.retail_sales?.toFixed(2) || '0.00'}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Retail</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#06b6d4' }}>
                                        {reportData.bills_paid?.total_bills || 0}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Bills Paid</div>
                                </div>
                                {canViewProfit && (
                                    <div className="card" style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: '2rem', fontWeight: 700, color: '#ef4444' }}>
                                            ₹{reportData.bills_paid?.total_bills_paid?.toFixed(2) || '0.00'}
                                        </div>
                                        <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Bills Amount</div>
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-2" style={{ gap: '2rem', marginBottom: '2rem' }}>
                                <div>
                                    <h3>Top Products</h3>
                                    <div className="card" style={{ overflowX: 'auto' }}>
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Product</th>
                                                    <th>Qty</th>
                                                    <th>Revenue</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {reportData.top_products?.map((product, index) => (
                                                    <tr key={index}>
                                                        <td>{product.product_name}</td>
                                                        <td>{product.quantity_sold}</td>
                                                        <td>₹{product.revenue.toFixed(2)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div>
                                    <h3>Bills Paid by Payment Method</h3>
                                    <div className="card" style={{ overflowX: 'auto' }}>
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Method</th>
                                                    <th>Count</th>
                                                    <th>Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {reportData.bills_by_method?.map((bill, index) => (
                                                    <tr key={index}>
                                                        <td>
                                                            {bill.method === 'cash' && '💵 '}
                                                            {bill.method === 'card' && '💳 '}
                                                            {bill.method === 'upi' && '📱 '}
                                                            {bill.method.charAt(0).toUpperCase() + bill.method.slice(1)}
                                                        </td>
                                                        <td>{bill.count}</td>
                                                        <td style={{ fontWeight: 'bold', color: '#10b981' }}>
                                                            ₹{bill.amount?.toFixed(2) || '0.00'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-2" style={{ gap: '2rem', marginBottom: '2rem' }}>
                                <div>
                                    <h3>Daily Breakdown</h3>
                                    <div className="card" style={{ overflowX: 'auto', maxHeight: '400px', overflowY: 'auto' }}>
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Date</th>
                                                    <th>Orders</th>
                                                    <th>Sales</th>
                                                    {canViewProfit && <th>Profit</th>}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {reportData.daily_breakdown?.map((day, index) => (
                                                    <tr key={index}>
                                                        <td>{day.date}</td>
                                                        <td>{day.orders}</td>
                                                        <td>₹{day.sales.toFixed(2)}</td>
                                                        {canViewProfit && (
                                                            <td style={{ color: day.profit >= 0 ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>
                                                                ₹{day.profit?.toFixed(2) || '0.00'}
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div>
                                    <h3>Payment Summary</h3>
                                    <div className="card">
                                        <div style={{ marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid #e5e7eb' }}>
                                                <span>Total Bills Paid:</span>
                                                <span style={{ fontWeight: 'bold', fontSize: '1.2em' }}>
                                                    {reportData.bills_paid?.total_bills || 0}
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid #e5e7eb' }}>
                                                <span>Total Amount Received:</span>
                                                <span style={{ fontWeight: 'bold', fontSize: '1.2em', color: '#10b981' }}>
                                                    ₹{reportData.bills_paid?.total_bills_paid?.toFixed(2) || '0.00'}
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem' }}>
                                                <span>Average Bill Amount:</span>
                                                <span style={{ fontWeight: 'bold', fontSize: '1.2em', color: '#2563eb' }}>
                                                    ₹{(reportData.bills_paid?.total_bills_paid / (reportData.bills_paid?.total_bills || 1)).toFixed(2) || '0.00'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {reportData && canViewProfit && pnlData && (
                        <div style={{ marginTop: '2rem' }}>
                            <h2 style={{ marginBottom: '1.5rem', color: '#1e40af' }}>
                                💰 Profit & Loss Statement
                            </h2>
                            
                            {/* P&L Summary Cards */}
                            <div className="grid" style={{ 
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: '1rem',
                                marginBottom: '2rem' 
                            }}>
                                <div className="card" style={{ textAlign: 'center', borderLeft: '4px solid #2563eb' }}>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#2563eb' }}>
                                        ₹{pnlData.totals?.total_revenue?.toFixed(2) || '0.00'}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Revenue</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center', borderLeft: '4px solid #ef4444' }}>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ef4444' }}>
                                        ₹{pnlData.totals?.total_cost?.toFixed(2) || '0.00'}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Cost of Goods Sold</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center', borderLeft: '4px solid #10b981' }}>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981' }}>
                                        ₹{pnlData.totals?.gross_profit?.toFixed(2) || '0.00'}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Gross Profit</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center', borderLeft: '4px solid #8b5cf6' }}>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#8b5cf6' }}>
                                        ₹{pnlData.totals?.net_profit?.toFixed(2) || '0.00'}
                                    </div>
                                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Net Profit</div>
                                </div>
                            </div>

                            {/* Profit Margin */}
                            {pnlData.totals?.total_revenue > 0 && (
                                <div className="card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ fontSize: '0.875rem', opacity: 0.9, marginBottom: '0.5rem' }}>Profit Margin</div>
                                            <div style={{ fontSize: '2rem', fontWeight: 700 }}>
                                                {((pnlData.totals?.net_profit / pnlData.totals?.total_revenue) * 100).toFixed(2)}%
                                            </div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>
                                                {pnlData.totals?.total_orders || 0} Orders
                                            </div>
                                            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>
                                                Avg: ₹{(pnlData.totals?.total_revenue / (pnlData.totals?.total_orders || 1)).toFixed(2)}/order
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Daily P&L Breakdown */}
                            <h3 style={{ marginBottom: '1rem' }}>Daily Profit Breakdown</h3>
                            <div className="card" style={{ overflowX: 'auto', maxHeight: '500px', overflowY: 'auto' }}>
                                <table>
                                    <thead style={{ position: 'sticky', top: 0, background: '#f3f4f6' }}>
                                        <tr>
                                            <th>Date</th>
                                            <th>Revenue</th>
                                            <th>COGS</th>
                                            <th>Gross Profit</th>
                                            <th>Orders</th>
                                            <th>Margin</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pnlData.daily_profits?.map((day, index) => (
                                            <tr key={index}>
                                                <td>{day.date}</td>
                                                <td style={{ color: '#2563eb', fontWeight: 'bold' }}>
                                                    ₹{day.total_revenue?.toFixed(2) || '0.00'}
                                                </td>
                                                <td style={{ color: '#ef4444' }}>
                                                    ₹{day.total_cost_of_goods?.toFixed(2) || '0.00'}
                                                </td>
                                                <td style={{ 
                                                    color: day.gross_profit >= 0 ? '#10b981' : '#ef4444',
                                                    fontWeight: 'bold'
                                                }}>
                                                    ₹{day.gross_profit?.toFixed(2) || '0.00'}
                                                </td>
                                                <td>{day.total_orders}</td>
                                                <td>
                                                    <span style={{ 
                                                        color: ((day.gross_profit / (day.total_revenue || 1)) * 100) >= 20 ? '#10b981' : '#f59e0b',
                                                        fontWeight: 'bold'
                                                    }}>
                                                        {((day.gross_profit / (day.total_revenue || 1)) * 100).toFixed(1)}%
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Revenue by Type */}
                            <div className="grid grid-2" style={{ gap: '2rem', marginTop: '2rem' }}>
                                <div>
                                    <h3>Revenue by Business Type</h3>
                                    <div className="card">
                                        <div style={{ marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                                <span>🍽️ Restaurant Revenue:</span>
                                                <span style={{ fontWeight: 'bold', color: '#f59e0b' }}>
                                                    ₹{pnlData.totals?.restaurant_revenue?.toFixed(2) || '0.00'}
                                                </span>
                                            </div>
                                            <div style={{ height: '8px', background: '#f3f4f6', borderRadius: '4px', overflow: 'hidden' }}>
                                                <div style={{ 
                                                    width: `${(pnlData.totals?.restaurant_revenue / (pnlData.totals?.total_revenue || 1)) * 100}%`,
                                                    height: '100%',
                                                    background: 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                                                }}></div>
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                                                {((pnlData.totals?.restaurant_revenue / (pnlData.totals?.total_revenue || 1)) * 100).toFixed(1)}% of total
                                            </div>
                                        </div>
                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                                <span>🛍️ Retail Revenue:</span>
                                                <span style={{ fontWeight: 'bold', color: '#8b5cf6' }}>
                                                    ₹{pnlData.totals?.retail_revenue?.toFixed(2) || '0.00'}
                                                </span>
                                            </div>
                                            <div style={{ height: '8px', background: '#f3f4f6', borderRadius: '4px', overflow: 'hidden' }}>
                                                <div style={{ 
                                                    width: `${(pnlData.totals?.retail_revenue / (pnlData.totals?.total_revenue || 1)) * 100}%`,
                                                    height: '100%',
                                                    background: 'linear-gradient(90deg, #8b5cf6, #a78bfa)'
                                                }}></div>
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                                                {((pnlData.totals?.retail_revenue / (pnlData.totals?.total_revenue || 1)) * 100).toFixed(1)}% of total
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h3>Key Metrics</h3>
                                    <div className="card">
                                        <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
                                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Average Daily Revenue</div>
                                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#2563eb' }}>
                                                ₹{(pnlData.totals?.total_revenue / (pnlData.daily_profits?.length || 1)).toFixed(2)}
                                            </div>
                                        </div>
                                        <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
                                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Average Daily Profit</div>
                                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981' }}>
                                                ₹{(pnlData.totals?.net_profit / (pnlData.daily_profits?.length || 1)).toFixed(2)}
                                            </div>
                                        </div>
                                        <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
                                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Average Order Value</div>
                                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>
                                                ₹{(pnlData.totals?.total_revenue / (pnlData.totals?.total_orders || 1)).toFixed(2)}
                                            </div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Days in Period</div>
                                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#6b7280' }}>
                                                {pnlData.daily_profits?.length || 0} days
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReportsPage;
