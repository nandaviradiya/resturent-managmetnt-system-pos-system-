import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { formatCurrency } from '../../utils/currency';
import './CashierDashboard.css';

const CashierDashboard = () => {
    const [tables, setTables] = useState([]);
    const [selectedTable, setSelectedTable] = useState(null);
    const [loading, setLoading] = useState(false);
    const [showPayment, setShowPayment] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [amountReceived, setAmountReceived] = useState('');
    const [lastReceipt, setLastReceipt] = useState(null);
    const [dailyProfit, setDailyProfit] = useState(null);
    const [profitLoading, setProfitLoading] = useState(false);
    const navigate = useNavigate();

    // Get current user from localStorage
    const user = JSON.parse(localStorage.getItem('user'));
    const canProcessPayment = user?.role === 'cashier';

    useEffect(() => {
        fetchTables();
        fetchDailyProfit();

        // Auto-refresh every 5 seconds to check for new bills
        const interval = setInterval(fetchTables, 5000);

        return () => clearInterval(interval);
    }, []);

    const fetchTables = async () => {
        try {
            const response = await api.get('/restaurant/tables');
            console.log('All tables:', response.data.data);
            const readyForPayment = response.data.data.filter(t =>
                t.status === 'occupied' && t.current_order?.status === 'ready_for_payment'
            );
            console.log('Tables ready for payment:', readyForPayment);
            setTables(response.data.data);
        } catch (error) {
            console.error('Failed to fetch tables:', error);
        }
    };

    const fetchDailyProfit = async () => {
        try {
            setProfitLoading(true);
            const today = new Date().toISOString().split('T')[0];
            const response = await api.get(`/reports/pnl?start_date=${today}&end_date=${today}`);
            
            if (response.data.success && response.data.data.totals) {
                setDailyProfit(response.data.data.totals);
            }
        } catch (error) {
            console.error('Failed to fetch daily profit:', error);
        } finally {
            setProfitLoading(false);
        }
    };

    const selectTable = async (tableId) => {
        try {
            const response = await api.get(`/restaurant/tables/${tableId}`);
            setSelectedTable(response.data.data);
        } catch (error) {
            alert('Failed to load table details');
        }
    };

    const closeTableBill = async () => {
        if (!canProcessPayment) {
            alert('Only cashiers can process payments');
            return;
        }

        if (!selectedTable || !selectedTable.current_order) return;

        const confirmed = window.confirm(
            `Process payment for Table ${selectedTable.table_number}?\nTotal: ₹${selectedTable.current_order.total?.toFixed(2)}`
        );

        if (!confirmed) return;

        setShowPayment(true);
    };

    const processTablePayment = async () => {
        if (!selectedTable) return;

        const total = selectedTable.current_order.total;

        if (paymentMethod === 'cash') {
            const received = parseFloat(amountReceived);
            if (!received || received < total) {
                alert(`Insufficient amount. Total: ₹${total.toFixed(2)}`);
                return;
            }
        }

        setLoading(true);

        try {
            await api.post(`/restaurant/tables/${selectedTable.id}/close`, {
                payment_method: paymentMethod,
                amount: paymentMethod === 'cash' ? parseFloat(amountReceived) : total
            });

            const receipt = {
                orderNumber: selectedTable.current_order.order_number,
                tableNumber: selectedTable.table_number,
                date: new Date().toLocaleString(),
                items: selectedTable.current_order.items,
                subtotal: selectedTable.current_order.subtotal,
                tax: selectedTable.current_order.tax,
                total: selectedTable.current_order.total,
                paymentMethod: paymentMethod,
                amountReceived: paymentMethod === 'cash' ? parseFloat(amountReceived) : total,
                change: paymentMethod === 'cash' ? parseFloat(amountReceived) - total : 0
            };

            setLastReceipt(receipt);
            setSelectedTable(null);
            setShowPayment(false);
            setAmountReceived('');
            fetchTables();
            fetchDailyProfit(); // Refresh daily profit after payment

            alert('Payment successful! Table closed.');
        } catch (error) {
            alert('Payment failed: ' + (error.response?.data?.error || 'Unknown error'));
        } finally {
            setLoading(false);
        }
    };

    const printReceipt = () => {
        if (!lastReceipt) return;

        const printWindow = window.open('', '', 'width=300,height=600');
        printWindow.document.write(`
      <html>
        <head>
          <title>Receipt - ${lastReceipt.orderNumber}</title>
          <style>
            body { font-family: monospace; padding: 20px; }
            h2 { text-align: center; margin: 10px 0; }
            .line { border-bottom: 1px dashed #000; margin: 10px 0; }
            .row { display: flex; justify-content: space-between; margin: 5px 0; }
            .total { font-weight: bold; font-size: 1.2em; }
          </style>
        </head>
        <body>
          <h2>POS SYSTEM</h2>
          <div class="line"></div>
          <div class="row"><span>Order #:</span><span>${lastReceipt.orderNumber}</span></div>
          ${lastReceipt.tableNumber ? `<div class="row"><span>Table:</span><span>${lastReceipt.tableNumber}</span></div>` : ''}
          <div class="row"><span>Date:</span><span>${lastReceipt.date}</span></div>
          <div class="line"></div>
          ${lastReceipt.items.map(item => `
            <div class="row">
              <span>${item.name || item.product_name}</span>
            </div>
            <div class="row">
              <span>${item.quantity} x ₹${item.price || item.unit_price}</span>
              <span>₹${(item.quantity * (item.price || item.unit_price)).toFixed(2)}</span>
            </div>
          `).join('')}
          <div class="line"></div>
          <div class="row"><span>Subtotal:</span><span>₹${lastReceipt.subtotal.toFixed(2)}</span></div>
          <div class="row"><span>Tax (10%):</span><span>₹${lastReceipt.tax.toFixed(2)}</span></div>
          <div class="row total"><span>TOTAL:</span><span>₹${lastReceipt.total.toFixed(2)}</span></div>
          <div class="line"></div>
          <div class="row"><span>Payment:</span><span>${lastReceipt.paymentMethod.toUpperCase()}</span></div>
          ${lastReceipt.paymentMethod === 'cash' ? `
            <div class="row"><span>Received:</span><span>₹${lastReceipt.amountReceived.toFixed(2)}</span></div>
            <div class="row"><span>Change:</span><span>₹${lastReceipt.change.toFixed(2)}</span></div>
          ` : ''}
          <div class="line"></div>
          <p style="text-align: center; margin-top: 20px;">Thank you for your business!</p>
        </body>
      </html>
    `);
        printWindow.document.close();
        printWindow.print();
    };

    const currentTotal = selectedTable?.current_order?.total || 0;
    const change = paymentMethod === 'cash' && amountReceived ? parseFloat(amountReceived) - currentTotal : 0;

    const getStatusColor = (status) => {
        const colors = {
            available: '#10b981',
            occupied: '#ef4444',
            reserved: '#f59e0b',
            cleaning: '#6b7280'
        };
        return colors[status] || '#6b7280';
    };

    return (
        <div className="cashier-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Cashier Station - Table Billing</h1>
                {!canProcessPayment && (
                    <span className="badge badge-warning">View Only</span>
                )}
            </header>

            {/* Daily Profit Summary Card */}
            <div className="daily-profit-card" style={{ 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '12px',
                padding: '1.5rem',
                marginBottom: '2rem',
                color: 'white',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', opacity: 0.9 }}>
                            💰 Today's Profit & Loss
                        </h3>
                        {profitLoading ? (
                            <p style={{ margin: 0, fontSize: '0.9rem' }}>Loading...</p>
                        ) : dailyProfit ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                                <div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.8, marginBottom: '0.25rem' }}>Revenue</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                                        {formatCurrency(dailyProfit.total_revenue || 0)}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.8, marginBottom: '0.25rem' }}>COGS</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#fca5a5' }}>
                                        {formatCurrency(dailyProfit.total_cost || 0)}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.8, marginBottom: '0.25rem' }}>Gross Profit</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#86efac' }}>
                                        {formatCurrency(dailyProfit.gross_profit || 0)}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.8, marginBottom: '0.25rem' }}>Net Profit</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#86efac' }}>
                                        {formatCurrency(dailyProfit.net_profit || 0)}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.8, marginBottom: '0.25rem' }}>Orders</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                                        {dailyProfit.total_orders || 0}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.8, marginBottom: '0.25rem' }}>Margin</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                                        {dailyProfit.total_revenue > 0 
                                            ? ((dailyProfit.net_profit / dailyProfit.total_revenue) * 100).toFixed(1) 
                                            : 0}%
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p style={{ margin: 0, fontSize: '0.9rem' }}>No completed orders today</p>
                        )}
                    </div>
                    <button 
                        onClick={fetchDailyProfit}
                        disabled={profitLoading}
                        style={{
                            background: 'rgba(255, 255, 255, 0.2)',
                            border: 'none',
                            color: 'white',
                            padding: '0.75rem 1rem',
                            borderRadius: '8px',
                            cursor: profitLoading ? 'not-allowed' : 'pointer',
                            fontSize: '0.875rem',
                            fontWeight: 600,
                            opacity: profitLoading ? 0.5 : 1,
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                            if (!profitLoading) {
                                e.target.style.background = 'rgba(255, 255, 255, 0.3)';
                            }
                        }}
                        onMouseLeave={(e) => {
                            e.target.style.background = 'rgba(255, 255, 255, 0.2)';
                        }}
                    >
                        {profitLoading ? '⏳ Refreshing...' : '🔄 Refresh'}
                    </button>
                </div>
            </div>

            {!canProcessPayment && (
                <div className="alert alert-info">
                    ℹ️ You are in view-only mode. Only cashiers can process payments.
                </div>
            )}

            <div className="tables-billing-content">
                <div className="tables-grid-section">
                    <h2>Bills Ready for Payment</h2>
                    <div className="tables-grid">
                        {tables.filter(t => t.status === 'occupied' && t.current_order?.status === 'ready_for_payment').map((table) => (
                            <div
                                key={table.id}
                                className={`table-card ${selectedTable?.id === table.id ? 'selected' : ''} bill-ready`}
                                onClick={() => selectTable(table.id)}
                                style={{ borderColor: '#f59e0b' }}
                            >
                                <div className="bill-ready-badge">🔔 Bill Ready</div>
                                <div className="table-number">{table.table_number}</div>
                                <div className="table-capacity">👥 {table.capacity}</div>
                                {table.current_order?.total != null && (
                                    <div className="table-total-amount">
                                        ₹{table.current_order.total.toFixed(2)}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    {tables.filter(t => t.status === 'occupied' && t.current_order?.status === 'ready_for_payment').length === 0 && (
                        <p className="text-secondary text-center">No bills ready for payment. Waiters will send bills here when ready.</p>
                    )}
                </div>

                {selectedTable && selectedTable.current_order && (
                    <div className="table-bill-section">
                        <div className="bill-header">
                            <h2>Table {selectedTable.table_number}</h2>
                            <span className="badge badge-info">{selectedTable.current_order.order_number}</span>
                        </div>

                        <div className="bill-items">
                            <h3>Order Items</h3>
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
                                    {selectedTable.current_order.items?.map((item) => (
                                        <tr key={item.id}>
                                            <td>{item.product_name}</td>
                                            <td>{item.quantity}</td>
                                            <td>₹{item.unit_price.toFixed(2)}</td>
                                            <td>₹{item.subtotal.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="bill-summary">
                            <div className="summary-row">
                                <span>Subtotal:</span>
                                <span>₹{selectedTable.current_order.subtotal?.toFixed(2)}</span>
                            </div>
                            <div className="summary-row">
                                <span>Tax:</span>
                                <span>₹{selectedTable.current_order.tax?.toFixed(2)}</span>
                            </div>
                            <div className="summary-row total">
                                <span>Total:</span>
                                <span>₹{selectedTable.current_order.total?.toFixed(2)}</span>
                            </div>
                        </div>

                        <button
                            onClick={closeTableBill}
                            className="btn btn-primary btn-block"
                            disabled={!canProcessPayment}
                        >
                            {canProcessPayment ? 'Process Payment' : 'View Only - Cannot Process'}
                        </button>
                    </div>
                )}
            </div>

            {/* Payment Modal */}
            {showPayment && (
                <div className="modal-overlay" onClick={() => setShowPayment(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h2>Payment</h2>

                        <div className="payment-summary">
                            <div className="summary-row total">
                                <span>Total Amount:</span>
                                <span>₹{currentTotal.toFixed(2)}</span>
                            </div>
                        </div>

                        <div className="payment-methods">
                            <label>Payment Method:</label>
                            <div className="payment-options">
                                <button
                                    className={`payment-option ${paymentMethod === 'cash' ? 'active' : ''}`}
                                    onClick={() => setPaymentMethod('cash')}
                                >
                                    💵 Cash
                                </button>
                                <button
                                    className={`payment-option ${paymentMethod === 'card' ? 'active' : ''}`}
                                    onClick={() => setPaymentMethod('card')}
                                >
                                    💳 Card
                                </button>
                                <button
                                    className={`payment-option ${paymentMethod === 'upi' ? 'active' : ''}`}
                                    onClick={() => setPaymentMethod('upi')}
                                >
                                    📱 UPI
                                </button>
                            </div>
                        </div>

                        {paymentMethod === 'cash' && (
                            <div className="cash-payment">
                                <label>Amount Received:</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="Enter amount"
                                    value={amountReceived}
                                    onChange={(e) => setAmountReceived(e.target.value)}
                                    autoFocus
                                />
                                {amountReceived && parseFloat(amountReceived) >= currentTotal && (
                                    <div className="change-display">
                                        <span>Change:</span>
                                        <span className="change-amount">₹{change.toFixed(2)}</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {paymentMethod === 'card' && (
                            <div className="card-payment">
                                <p className="text-secondary">Please swipe/insert card at terminal</p>
                                <div className="terminal-status">
                                    <span>✓ Terminal Ready</span>
                                </div>
                            </div>
                        )}

                        {paymentMethod === 'upi' && (
                            <div className="upi-payment">
                                <p className="text-secondary">Scan QR code or enter UPI ID</p>
                                <div className="qr-placeholder">
                                    <div className="qr-code">QR</div>
                                    <p>Amount: ₹{currentTotal.toFixed(2)}</p>
                                </div>
                            </div>
                        )}

                        <div className="modal-actions">
                            <button
                                onClick={processTablePayment}
                                className="btn btn-primary btn-block"
                                disabled={loading || (paymentMethod === 'cash' && (!amountReceived || parseFloat(amountReceived) < currentTotal))}
                            >
                                {loading ? 'Processing...' : 'Complete Payment'}
                            </button>
                            <button
                                onClick={() => setShowPayment(false)}
                                className="btn btn-outline btn-block"
                                disabled={loading}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CashierDashboard;
