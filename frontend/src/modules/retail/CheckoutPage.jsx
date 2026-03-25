import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import './CheckoutPage.css';

const CheckoutPage = () => {
    const [cart, setCart] = useState([]);
    const [products, setProducts] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPayment, setShowPayment] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [amountReceived, setAmountReceived] = useState('');
    const [lastReceipt, setLastReceipt] = useState(null);
    const navigate = useNavigate();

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

    const searchByBarcode = async (barcode) => {
        try {
            const response = await api.get(`/retail/products/barcode/${barcode}`);
            addToCart(response.data.data);
            setSearchQuery('');
        } catch (error) {
            alert('Product not found');
        }
    };

    const addToCart = (product) => {
        const existingItem = cart.find(item => item.product_id === product.id);

        if (existingItem) {
            setCart(cart.map(item =>
                item.product_id === product.id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            ));
        } else {
            setCart([...cart, {
                product_id: product.id,
                name: product.name,
                price: product.price,
                quantity: 1
            }]);
        }
    };

    const updateQuantity = (productId, newQuantity) => {
        if (newQuantity <= 0) {
            setCart(cart.filter(item => item.product_id !== productId));
        } else {
            setCart(cart.map(item =>
                item.product_id === productId
                    ? { ...item, quantity: newQuantity }
                    : item
            ));
        }
    };

    const calculateTotal = () => {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = subtotal * 0.10;
        return { subtotal, tax, total: subtotal + tax };
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.length > 0) {
            searchByBarcode(searchQuery);
        }
    };

    const openPaymentModal = () => {
        if (cart.length === 0) {
            alert('Cart is empty');
            return;
        }
        setShowPayment(true);
        setAmountReceived('');
    };

    const handleCheckout = async () => {
        if (cart.length === 0) {
            alert('Cart is empty');
            return;
        }

        // Validate payment
        const { total } = calculateTotal();
        if (paymentMethod === 'cash') {
            const received = parseFloat(amountReceived);
            if (!received || received < total) {
                alert(`Insufficient amount. Total: $${total.toFixed(2)}`);
                return;
            }
        }

        setLoading(true);

        try {
            const response = await api.post('/retail/checkout', {
                items: cart,
                payment_method: paymentMethod
            });

            const order = response.data.data;

            // Create receipt
            const receipt = {
                orderNumber: order.order_number,
                date: new Date().toLocaleString(),
                items: cart,
                subtotal: order.subtotal,
                tax: order.tax,
                total: order.total,
                paymentMethod: paymentMethod,
                amountReceived: paymentMethod === 'cash' ? parseFloat(amountReceived) : order.total,
                change: paymentMethod === 'cash' ? parseFloat(amountReceived) - order.total : 0
            };

            setLastReceipt(receipt);
            setCart([]);
            setShowPayment(false);
            setAmountReceived('');

            alert('Payment successful!');
        } catch (error) {
            alert(error.response?.data?.error || 'Checkout failed');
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
          <div class="row"><span>Date:</span><span>${lastReceipt.date}</span></div>
          <div class="line"></div>
          ${lastReceipt.items.map(item => `
            <div class="row">
              <span>${item.name}</span>
            </div>
            <div class="row">
              <span>${item.quantity} x $${item.price.toFixed(2)}</span>
              <span>$${(item.quantity * item.price).toFixed(2)}</span>
            </div>
          `).join('')}
          <div class="line"></div>
          <div class="row"><span>Subtotal:</span><span>$${lastReceipt.subtotal.toFixed(2)}</span></div>
          <div class="row"><span>Tax (10%):</span><span>$${lastReceipt.tax.toFixed(2)}</span></div>
          <div class="row total"><span>TOTAL:</span><span>$${lastReceipt.total.toFixed(2)}</span></div>
          <div class="line"></div>
          <div class="row"><span>Payment:</span><span>${lastReceipt.paymentMethod.toUpperCase()}</span></div>
          ${lastReceipt.paymentMethod === 'cash' ? `
            <div class="row"><span>Received:</span><span>$${lastReceipt.amountReceived.toFixed(2)}</span></div>
            <div class="row"><span>Change:</span><span>$${lastReceipt.change.toFixed(2)}</span></div>
          ` : ''}
          <div class="line"></div>
          <p style="text-align: center; margin-top: 20px;">Thank you for your business!</p>
        </body>
      </html>
    `);
        printWindow.document.close();
        printWindow.print();
    };

    const { subtotal, tax, total } = calculateTotal();
    const change = paymentMethod === 'cash' && amountReceived ? parseFloat(amountReceived) - total : 0;

    return (
        <div className="checkout-container">
            <header className="page-header">
                <button onClick={() => navigate('/dashboard')} className="btn btn-outline">← Back</button>
                <h1>Retail Checkout</h1>
                <div></div>
            </header>

            <div className="checkout-content">
                <div className="products-section">
                    <form onSubmit={handleSearch} className="search-bar">
                        <input
                            type="text"
                            placeholder="Scan barcode or search product..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoFocus
                        />
                        <button type="submit" className="btn btn-primary">Search</button>
                    </form>

                    <div className="products-list">
                        {products.filter(p =>
                            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (p.barcode && p.barcode.includes(searchQuery))
                        ).slice(0, 20).map((product) => (
                            <div
                                key={product.id}
                                className="product-item"
                                onClick={() => addToCart(product)}
                            >
                                <div>
                                    <div className="product-name">{product.name}</div>
                                    <div className="product-meta">
                                        {product.sku} • Stock: {product.stock_quantity}
                                    </div>
                                </div>
                                <div className="product-price">${product.price.toFixed(2)}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="cart-section">
                    <h2>Cart ({cart.length} items)</h2>

                    <div className="cart-items">
                        {cart.length === 0 ? (
                            <p className="text-secondary text-center">Cart is empty</p>
                        ) : (
                            cart.map((item) => (
                                <div key={item.product_id} className="cart-item">
                                    <div className="cart-item-info">
                                        <div className="cart-item-name">{item.name}</div>
                                        <div className="cart-item-price">${item.price.toFixed(2)}</div>
                                    </div>
                                    <div className="cart-item-controls">
                                        <button
                                            onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                                            className="qty-btn"
                                        >
                                            −
                                        </button>
                                        <span className="qty-display">{item.quantity}</span>
                                        <button
                                            onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                                            className="qty-btn"
                                        >
                                            +
                                        </button>
                                        <div className="cart-item-total">
                                            ${(item.price * item.quantity).toFixed(2)}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="cart-summary">
                        <div className="summary-row">
                            <span>Subtotal:</span>
                            <span>${subtotal.toFixed(2)}</span>
                        </div>
                        <div className="summary-row">
                            <span>Tax (10%):</span>
                            <span>${tax.toFixed(2)}</span>
                        </div>
                        <div className="summary-row total">
                            <span>Total:</span>
                            <span>${total.toFixed(2)}</span>
                        </div>
                    </div>

                    <button
                        onClick={openPaymentModal}
                        className="btn btn-primary btn-block"
                        disabled={cart.length === 0}
                    >
                        Proceed to Payment
                    </button>

                    {cart.length > 0 && (
                        <button
                            onClick={() => setCart([])}
                            className="btn btn-outline btn-block mt-2"
                        >
                            Clear Cart
                        </button>
                    )}

                    {lastReceipt && (
                        <button
                            onClick={printReceipt}
                            className="btn btn-secondary btn-block mt-2"
                        >
                            Print Last Receipt
                        </button>
                    )}
                </div>
            </div>

            {/* Payment Modal */}
            {showPayment && (
                <div className="modal-overlay" onClick={() => setShowPayment(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h2>Payment</h2>

                        <div className="payment-summary">
                            <div className="summary-row total">
                                <span>Total Amount:</span>
                                <span>${total.toFixed(2)}</span>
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
                                {amountReceived && parseFloat(amountReceived) >= total && (
                                    <div className="change-display">
                                        <span>Change:</span>
                                        <span className="change-amount">${change.toFixed(2)}</span>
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
                                    <p>Amount: ${total.toFixed(2)}</p>
                                </div>
                            </div>
                        )}

                        <div className="modal-actions">
                            <button
                                onClick={handleCheckout}
                                className="btn btn-primary btn-block"
                                disabled={loading || (paymentMethod === 'cash' && (!amountReceived || parseFloat(amountReceived) < total))}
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

export default CheckoutPage;
