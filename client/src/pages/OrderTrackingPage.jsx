import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageSearch } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka } from '../context/ShoppingCartContext.jsx';

export default function OrderTrackingPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const res = await api.trackOrder(orderNumber, phone);
      setOrder(res.order);
    } catch (err) {
      setError(err.message || 'Could not find that order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Orders &amp; Help</span>
      </nav>

      <div className="page-head">
        <div className="eyebrow">Order Help</div>
        <h1>My Orders &amp; Delivery Help</h1>
        <p style={{ margin: 0, color: 'var(--muted)', maxWidth: 620 }}>
          Track any Skinora Cash on Delivery order using your order number and phone number.
          Logged-in customers can also see every order, and cancel one before it is packed, in{' '}
          <Link to="/account/orders" style={{ color: 'var(--wine)', textDecoration: 'underline' }}>
            My Account
          </Link>
          .
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 36,
          paddingTop: 34
        }}
      >
        <section
          style={{
            background: 'var(--cream)',
            border: '1px solid var(--line)',
            padding: 28
          }}
        >
          <div className="eyebrow" style={{ marginBottom: 12 }}>
            <PackageSearch size={14} /> Order Tracking
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              color: 'var(--wine)',
              margin: '0 0 16px',
              fontSize: 26,
              fontWeight: 500
            }}
          >
            Check order status
          </h2>

          <form onSubmit={handleTrack}>
            <div className="field">
              <label htmlFor="trk-no">Order number</label>
              <input
                id="trk-no"
                className="input"
                required
                placeholder="e.g. SKN-10001"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="trk-phone">Mobile number used at checkout</label>
              <input
                id="trk-phone"
                className="input"
                required
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-wine" disabled={loading}>
              {loading ? 'Checking...' : 'Track order'}
            </button>
          </form>

          {error && (
            <div style={{ marginTop: 14, color: '#8b2029', fontSize: 13.5 }}>{error}</div>
          )}

          {order && (
            <div
              style={{
                marginTop: 22,
                background: 'var(--bg)',
                border: '1px solid var(--line-strong)',
                padding: 18
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ color: 'var(--wine)', fontSize: 17 }}>{order.orderNumber}</strong>
                <span className="status-badge">{order.status}</span>
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-soft)', display: 'grid', gap: 4 }}>
                <span>Recipient: {order.customerName}</span>
                <span>Address: {order.address}</span>
                <span>Payment: {order.paymentMethod}</span>
                <span>Total: <strong>{formatTaka(order.total)}</strong></span>
              </div>
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
                {order.items.map((it, idx) => (
                  <div key={idx} style={{ fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>
                        {it.name} ({it.variantLabel}) × {it.quantity}
                      </span>
                      <span>{formatTaka(it.price * it.quantity)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section style={{ display: 'grid', gap: 24, alignContent: 'start' }}>
          <div id="shipping" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 18 }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 8px' }}>
              Shipping &amp; Delivery
            </h3>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
              Inside Dhaka delivery is <strong>৳70</strong> (1–2 business days). Outside Dhaka
              nationwide delivery is <strong>৳120</strong> (2–4 business days). All orders ship with
              Cash on Delivery.
            </p>
          </div>

          <div id="returns" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 18 }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 8px' }}>
              Authenticity &amp; Returns
            </h3>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
              Skinora does not make its own products. We import authentic Korean skincare from South
              Korea, and every product arrives factory-sealed. If you receive a damaged parcel or the
              wrong item, contact us within 48 hours of delivery with a photo for an immediate free
              replacement.
            </p>
          </div>

          <div id="faq">
            <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 8px' }}>
              Frequently Asked Questions
            </h3>
            <p style={{ margin: '0 0 10px', color: 'var(--ink-soft)' }}>
              <strong>Do I need an account to order?</strong> Yes — you need to{' '}
              <Link to="/login" style={{ color: 'var(--wine)', textDecoration: 'underline' }}>
                log in
              </Link>{' '}
              or{' '}
              <Link to="/register" style={{ color: 'var(--wine)', textDecoration: 'underline' }}>
                create a free account
              </Link>{' '}
              to place an order. You can browse and add items to your bag first — at checkout you will be
              asked to log in, and your bag is kept. Your account also shows all your orders and their
              status.
            </p>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
              <strong>How do I get routine help?</strong> Message our team on the{' '}
              <Link to="/contact" style={{ color: 'var(--wine)', textDecoration: 'underline' }}>
                Contact page
              </Link>{' '}
              with your skin type and concerns.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
