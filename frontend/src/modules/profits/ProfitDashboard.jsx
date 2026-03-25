import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { formatCurrency } from '../../utils/currency';
import './ProfitDashboard.css';

const ProfitDashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('dashboard'); // 'dashboard', 'daily', 'monthly', 'yearly'
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [profitData, setProfitData] = useState(null);
    const [timeRange, setTimeRange] = useState('current'); // 'current', 'custom'
    const [resettingProfit, setResettingProfit] = useState(false);

    const user = JSON.parse(localStorage.getItem('user'));
    const canViewProfit = user?.role && ['admin', 'manager', 'cashier'].includes(user.role.toLowerCase());
    const canResetProfit = user?.role && ['admin', 'manager'].includes(user.role.toLowerCase());

    useEffect(() => {
        if (!canViewProfit) {
            alert('Access denied. Cashiers, managers, and admins only.');
            navigate('/dashboard');
            return;
        }
        fetchProfitDashboard();
    }, [selectedYear, selectedMonth]);

    const fetchProfitDashboard = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/reports/profits/dashboard?year=${selectedYear}&month=${selectedMonth}`);
            
            if (response.data.success) {
                setProfitData(response.data.data);
            }
        } catch (error) {
            console.error('Failed to fetch profit dashboard:', error);
            alert('Failed to load profit data');
        } finally {
            setLoading(false);
        }
    };

    const resetProfitBoard = async () => {
        const confirmed = window.confirm(
            '⚠️ Reset Profit Board?\n\nThis will permanently delete ALL stored profit data (daily, monthly, and yearly records). This action cannot be undone.\n\nAre you sure you want to continue?'
        );
        if (!confirmed) return;

        setResettingProfit(true);
        try {
            await api.delete('/reports/profits/reset');
            setProfitData(null);
            alert('✅ Profit board has been reset. All profit records have been cleared.');
        } catch (error) {
            const msg = error.response?.data?.error || 'Failed to reset profit data';
            alert('❌ ' + msg);
        } finally {
            setResettingProfit(false);
        }
    };

    const getMonthName = (monthNum) => {
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return months[monthNum - 1];
    };

    // Remove the old formatCurrency function since we're using the utility

    const renderDashboardView = () => {
        if (!profitData) return null;

        return (
            <div className="profit-dashboard-container">
                {/* Summary Cards */}
                <div className="summary-section">
                    <h2 className="section-title">📊 Profit Overview</h2>
                    
                    <div className="summary-cards">
                        {/* Current Month Card */}
                        <div className="summary-card month-card">
                            <h3>📅 This Month</h3>
                            <div className="card-content">
                                <div className="metric">
                                    <span className="label">Revenue</span>
                                    <span className="value revenue">{formatCurrency(profitData.current_month.totals.total_revenue)}</span>
                                </div>
                                <div className="metric">
                                    <span className="label">Net Profit</span>
                                    <span className="value profit">{formatCurrency(profitData.current_month.totals.net_profit)}</span>
                                </div>
                                <div className="metric">
                                    <span className="label">Orders</span>
                                    <span className="value">{profitData.current_month.totals.total_orders}</span>
                                </div>
                                <div className="period-badge">{getMonthName(selectedMonth)} {selectedYear}</div>
                            </div>
                        </div>

                        {/* Current Year Card */}
                        <div className="summary-card year-card">
                            <h3>📈 This Year</h3>
                            <div className="card-content">
                                <div className="metric">
                                    <span className="label">Revenue</span>
                                    <span className="value revenue">{formatCurrency(profitData.current_year.totals.total_revenue)}</span>
                                </div>
                                <div className="metric">
                                    <span className="label">Net Profit</span>
                                    <span className="value profit">{formatCurrency(profitData.current_year.totals.net_profit)}</span>
                                </div>
                                <div className="metric">
                                    <span className="label">Orders</span>
                                    <span className="value">{profitData.current_year.totals.total_orders}</span>
                                </div>
                                <div className="period-badge">{selectedYear}</div>
                            </div>
                        </div>

                        {/* All Time Card */}
                        <div className="summary-card alltime-card">
                            <h3>🏆 All Time</h3>
                            <div className="card-content">
                                <div className="metric">
                                    <span className="label">Total Revenue</span>
                                    <span className="value revenue">
                                        {formatCurrency(profitData.all_years.reduce((sum, y) => sum + (y.total_revenue || 0), 0))}
                                    </span>
                                </div>
                                <div className="metric">
                                    <span className="label">Total Profit</span>
                                    <span className="value profit">
                                        {formatCurrency(profitData.all_years.reduce((sum, y) => sum + (y.net_profit || 0), 0))}
                                    </span>
                                </div>
                                <div className="metric">
                                    <span className="label">Years</span>
                                    <span className="value">{profitData.all_years.length}</span>
                                </div>
                                <div className="period-badge">Lifetime</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Daily Profits Table */}
                <div className="data-section">
                    <div className="section-header">
                        <h2>📅 Daily Profits - {getMonthName(selectedMonth)} {selectedYear}</h2>
                        <button 
                            className="btn btn-primary"
                            onClick={() => setViewMode('daily')}
                        >
                            View All Days →
                        </button>
                    </div>
                    
                    {profitData.current_month.profits && profitData.current_month.profits.length > 0 ? (
                        <div className="table-responsive">
                            <table className="profit-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Day</th>
                                        <th>Revenue</th>
                                        <th>COGS</th>
                                        <th>Gross Profit</th>
                                        <th>Net Profit</th>
                                        <th>Orders</th>
                                        <th>Margin</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {profitData.current_month.profits.slice(0, 10).map((day) => {
                                        const margin = ((day.net_profit / (day.total_revenue || 1)) * 100);
                                        return (
                                            <tr key={day.id}>
                                                <td>{day.date}</td>
                                                <td>{day.day_of_week}</td>
                                                <td className="revenue">{formatCurrency(day.total_revenue)}</td>
                                                <td className="cogs">{formatCurrency(day.total_cost_of_goods)}</td>
                                                <td className="gross-profit">{formatCurrency(day.gross_profit)}</td>
                                                <td className="net-profit">{formatCurrency(day.net_profit)}</td>
                                                <td>{day.total_orders}</td>
                                                <td className={`margin ${margin >= 50 ? 'positive' : margin >= 30 ? 'moderate' : 'low'}`}>
                                                    {margin.toFixed(1)}%
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="no-data">
                            <p>No profit data available for this month</p>
                        </div>
                    )}
                </div>

                {/* Monthly Performance */}
                <div className="data-section">
                    <div className="section-header">
                        <h2>📊 Monthly Performance - {selectedYear}</h2>
                        <button 
                            className="btn btn-primary"
                            onClick={() => setViewMode('monthly')}
                        >
                            View All Months →
                        </button>
                    </div>
                    
                    {profitData.current_year.monthly_summary && profitData.current_year.monthly_summary.length > 0 ? (
                        <div className="months-grid">
                            {profitData.current_year.monthly_summary.map((month) => {
                                const margin = ((month.net_profit / (month.total_revenue || 1)) * 100);
                                return (
                                    <div key={month.id} className="month-summary-card">
                                        <h4>{month.month_name}</h4>
                                        <div className="month-metrics">
                                            <div className="month-metric">
                                                <span className="label">Revenue</span>
                                                <span className="value">{formatCurrency(month.total_revenue)}</span>
                                            </div>
                                            <div className="month-metric">
                                                <span className="label">Profit</span>
                                                <span className="value profit">{formatCurrency(month.net_profit)}</span>
                                            </div>
                                            <div className="month-metric">
                                                <span className="label">Orders</span>
                                                <span className="value">{month.total_orders}</span>
                                            </div>
                                            <div className={`month-margin ${margin >= 50 ? 'positive' : margin >= 30 ? 'moderate' : 'low'}`}>
                                                {margin.toFixed(1)}% margin
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="no-data">
                            <p>No monthly data available for {selectedYear}</p>
                        </div>
                    )}
                </div>

                {/* Yearly Summary */}
                <div className="data-section">
                    <div className="section-header">
                        <h2>🏆 Yearly Summary</h2>
                        <button 
                            className="btn btn-primary"
                            onClick={() => setViewMode('yearly')}
                        >
                            View All Years →
                        </button>
                    </div>
                    
                    {profitData.all_years && profitData.all_years.length > 0 ? (
                        <div className="years-grid">
                            {profitData.all_years.map((year) => {
                                const margin = ((year.net_profit / (year.total_revenue || 1)) * 100);
                                return (
                                    <div key={year.id} className="year-summary-card">
                                        <h3>{year.year}</h3>
                                        <div className="year-highlights">
                                            {year.best_month && (
                                                <div className="best-month">
                                                    🌟 Best Month: <strong>{year.best_month}</strong> ({formatCurrency(year.best_month_profit)})
                                                </div>
                                            )}
                                            <div className="year-metrics-row">
                                                <div className="year-metric">
                                                    <span>Revenue:</span>
                                                    <strong>{formatCurrency(year.total_revenue)}</strong>
                                                </div>
                                                <div className="year-metric">
                                                    <span>Profit:</span>
                                                    <strong className="profit">{formatCurrency(year.net_profit)}</strong>
                                                </div>
                                                <div className="year-metric">
                                                    <span>Orders:</span>
                                                    <strong>{year.total_orders}</strong>
                                                </div>
                                            </div>
                                            <div className={`year-margin ${margin >= 50 ? 'positive' : margin >= 30 ? 'moderate' : 'low'}`}>
                                                {margin.toFixed(1)}% avg margin
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="no-data">
                            <p>No yearly data available</p>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderDailyView = () => {
        // Implementation for detailed daily view
        return (
            <div className="detailed-view">
                <div className="view-header">
                    <button className="btn btn-back" onClick={() => setViewMode('dashboard')}>← Back to Dashboard</button>
                    <h2>📅 All Daily Profits</h2>
                    <div></div>
                </div>
                {/* Reuse table from dashboard with all records */}
            </div>
        );
    };

    if (!canViewProfit) {
        return null;
    }

    return (
        <div className="profit-dashboard-wrapper">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>💰 Profit & Loss Dashboard</h1>
                <div className="header-actions">
                    <span className="user-role-badge">{user?.role}</span>
                    {canResetProfit && (
                        <button
                            onClick={resetProfitBoard}
                            disabled={resettingProfit}
                            className="btn"
                            style={{
                                background: resettingProfit ? '#9ca3af' : '#ef4444',
                                color: 'white',
                                border: 'none',
                                cursor: resettingProfit ? 'not-allowed' : 'pointer',
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.4rem'
                            }}
                        >
                            {resettingProfit ? '⏳ Resetting...' : '🗑️ Reset Profit Board'}
                        </button>
                    )}
                </div>
            </header>

            <main className="profit-main-content">
                {loading ? (
                    <div className="loading-container">
                        <div className="spinner"></div>
                        <p>Loading profit data...</p>
                    </div>
                ) : (
                    <>
                        {/* Quick Filters */}
                        <div className="quick-filters">
                            <div className="filter-group">
                                <label>Year:</label>
                                <select 
                                    value={selectedYear} 
                                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                                    className="filter-select"
                                >
                                    {[2024, 2025, 2026, 2027].map(year => (
                                        <option key={year} value={year}>{year}</option>
                                    ))}
                                </select>
                            </div>
                            
                            <div className="filter-group">
                                <label>Month:</label>
                                <select 
                                    value={selectedMonth} 
                                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                                    className="filter-select"
                                >
                                    {[
                                        { num: 1, name: 'January' },
                                        { num: 2, name: 'February' },
                                        { num: 3, name: 'March' },
                                        { num: 4, name: 'April' },
                                        { num: 5, name: 'May' },
                                        { num: 6, name: 'June' },
                                        { num: 7, name: 'July' },
                                        { num: 8, name: 'August' },
                                        { num: 9, name: 'September' },
                                        { num: 10, name: 'October' },
                                        { num: 11, name: 'November' },
                                        { num: 12, name: 'December' }
                                    ].map(m => (
                                        <option key={m.num} value={m.num}>{m.name}</option>
                                    ))}
                                </select>
                            </div>

                            <button 
                                className="btn btn-primary"
                                onClick={fetchProfitDashboard}
                            >
                                🔄 Refresh
                            </button>
                        </div>

                        {renderDashboardView()}
                    </>
                )}
            </main>
        </div>
    );
};

export default ProfitDashboard;
