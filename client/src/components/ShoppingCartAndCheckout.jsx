import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, MessageCircle, ShieldCheck, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka, useStore } from '../context/ShoppingCartContext.jsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { testPaymentLabel } from '../utils/paymentHelpers.jsx';

export default function ShoppingCartAndCheckout() {
  const {
    bag,
    bagSubtotal,
    drawerOpen,
    drawerView,
    setDrawerView,
    closeBag,
    updateItemQty,
    removeItem,
    clearBag,
    lastOrder,
    setLastOrder
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('inside_dhaka');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  // 'cod' = Cash on Delivery, 'online' = SSLCOMMERZ (only offered when the server has it switched on)
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [redirecting, setRedirecting] = useState(false);

  // ---- Checkout needs a customer account ----
  const { customer, authReady } = useCustomerAuth();
  const navigate = useNavigate();
  const location = useLocation();

  /** Visitor → close the bag (it is kept) and go to the login page; afterwards checkout opens again. */
  const goToLogin = () => {
    closeBag();
    setDrawerView('bag');
    const from = location.pathname + location.search;
    navigate(`/login?next=checkout&from=${encodeURIComponent(from)}`);
  };

  const startCheckout = () => {
    if (!customer) goToLogin();
    else setDrawerView('checkout');
  };

  // Any way into the checkout (Checkout button, "Buy now") is stopped here for visitors
  useEffect(() => {
    if (drawerOpen && drawerView === 'checkout' && authReady && !customer) goToLogin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawerOpen, drawerView, authReady, customer]);

  // Fill in the customer's name and mobile number (they can still be changed for this delivery)
  useEffect(() => {
    if (drawerView !== 'checkout' || !customer) return;
    setCustomerName((v) => v || customer.name || '');
    setPhone((v) => v || customer.phone || '');
  }, [drawerView, customer]);

  // Ask the server whether online payment is available whenever the checkout opens
  useEffect(() => {
    if (!drawerOpen || drawerView !== 'checkout') return;
    api
      .getPaymentConfig()
      .then(setPaymentConfig)
      .catch(() => setPaymentConfig({ enabled: false }));
  }, [drawerOpen, drawerView]);

  const onlineAvailable = Boolean(paymentConfig?.enabled);
  const payOnline = onlineAvailable && paymentMethod === 'online';

  if (!drawerOpen) return null;

  const deliveryFee = area === 'inside_dhaka' ? 70 : 120;
  const grandTotal = bagSubtotal + deliveryFee;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (!customer) {
      goToLogin();
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        customerName,
        phone,
        area,
        address,
        note,
        paymentMethod: payOnline ? 'online' : 'cod',
        items: bag.map((item) => ({
          productId: item.productId,
          name: item.name,
          image: item.image,
          variantLabel: item.variantLabel,
          quantity: item.quantity
        }))
      });
      if (payOnline) {
        // Go to the secure SSLCOMMERZ payment page. The bag is kept until the payment is confirmed.
        if (!res.payment?.redirectUrl) throw new Error('The payment page could not be opened. Please try again.');
        setRedirecting(true);
        window.location.assign(res.payment.redirectUrl);
        return;
      }
      setLastOrder(res.order);
      clearBag();
      setDrawerView('success');
      setCustomerName('');
      setPhone('');
      setAddress('');
      setNote('');
    } catch (err) {
      if (err.status === 401) {
        // login expired — log in again; the bag stays saved in the account
        goToLogin();
        return;
      }
      setError(err.message || 'Could not place order. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummaryUrl = () => {
    const lines = bag.map(
      (i) => `• ${i.name} (${i.variantLabel}) × ${i.quantity} = ${formatTaka(i.price * i.quantity)}`
    );
    const msg = [
      'Hello Skinora, I would like to place an order:',
      ...lines,
      `Delivery: ${area === 'inside_dhaka' ? 'Inside Dhaka (৳70)' : 'Outside Dhaka (৳120)'}`,
      `Total (COD): ${formatTaka(grandTotal)}`,
      customerName ? `Name: ${customerName}` : '',
      phone ? `Phone: ${phone}` : '',
      address ? `Address: ${address}` : ''
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/8801900000000?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="backdrop" onClick={closeBag}>
      <aside className="drawer" aria-label="Shopping bag" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>
            {drawerView === 'bag' && 'Your bag'}
            {drawerView === 'checkout' && 'Delivery details'}
            {drawerView === 'success' && 'Order confirmed'}
          </h2>
          <button type="button" className="icon-btn" aria-label="Close bag" onClick={closeBag}>
            <X size={20} />
          </button>
        </div>

        {/* BAG VIEW */}
        {drawerView === 'bag' && (
          <>
            <div className="drawer-body">
              {bag.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '56px 12px' }}>
                  <ShoppingBag size={36} strokeWidth={1.3} color="#a48a80" style={{ margin: '0 auto 14px' }} />
                  <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 8px' }}>
                    Your bag is empty
                  </h3>
                  <p style={{ color: '#6f6461', fontSize: 14, margin: '0 0 22px' }}>
                    Explore gentle cleansers, targeted serums, and daily sunscreens curated for real skin.
                  </p>
                  <Link to="/shop" className="btn btn-wine" onClick={closeBag}>
                    Shop skincare
                  </Link>
                </div>
              ) : (
                <>
                  {bag.map((item) => (
                    <div key={item.key} className="bag-item">
                      <img src={item.image || '/images/prod-cleanser-gel.jpg'} alt={item.name} />
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <Link
                            to={`/product/${item.slug}`}
                            onClick={closeBag}
                            style={{ fontWeight: 500, fontSize: 14.5, lineHeight: 1.3 }}
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label="Remove item"
                            style={{ background: 'transparent', border: 0, color: '#6f6461', padding: 2 }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div style={{ fontSize: 12.5, color: '#6f6461', margin: '3px 0 8px' }}>
                          {item.variantLabel} · {formatTaka(item.price)}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div className="qty-stepper" style={{ height: 32 }}>
                            <button
                              type="button"
                              style={{ height: 30, width: 28 }}
                              onClick={() => updateItemQty(item.key, -1)}
                            >
                              −
                            </button>
                            <span style={{ fontSize: 13 }}>{item.quantity}</span>
                            <button
                              type="button"
                              style={{ height: 30, width: 28 }}
                              onClick={() => updateItemQty(item.key, 1)}
                            >
                              +
                            </button>
                          </div>
                          <strong>{formatTaka(item.price * item.quantity)}</strong>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div
                    style={{
                      background: 'var(--cream)',
                      border: '1px solid var(--line)',
                      padding: 14,
                      fontSize: 13,
                      color: '#414141'
                    }}
                  >
                    <strong>Cash on delivery</strong> · Inside Dhaka ৳70 (1–2 days) · Outside Dhaka
                    ৳120 (2–4 days)
                  </div>
                </>
              )}
            </div>

            {bag.length > 0 && (
              <div className="drawer-foot">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}>
                  <span>Subtotal</span>
                  <strong>{formatTaka(bagSubtotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13, color: '#6f6461' }}>
                  <span>Delivery</span>
                  <span>৳70 – ৳120</span>
                </div>
                <button
                  type="button"
                  className="btn btn-wine"
                  style={{ width: '100%' }}
                  onClick={startCheckout}
                >
                  Checkout
                </button>
                {authReady && !customer && (
                  <p className="bag-login-note">You'll be asked to log in or create an account to place your order.</p>
                )}
              </div>
            )}
          </>
        )}

        {/* IN-DRAWER CHECKOUT VIEW */}
        {drawerView === 'checkout' && (
          <form onSubmit={handlePlaceOrder} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="drawer-body">
              {error && (
                <div
                  style={{
                    background: '#f8e3e5',
                    border: '1px solid #dca7ad',
                    color: '#8b2029',
                    padding: '10px 12px',
                    fontSize: 13,
                    marginBottom: 14
                  }}
                >
                  {error}
                </div>
              )}

              <div className="field">
                <label htmlFor="chk-name">Full name *</label>
                <input
                  id="chk-name"
                  className="input"
                  required
                  placeholder="Your full name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="chk-phone">Mobile number *</label>
                <input
                  id="chk-phone"
                  className="input"
                  required
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Delivery area *</label>
                <div className="area-cards">
                  <button
                    type="button"
                    className={`area-card ${area === 'inside_dhaka' ? 'is-active' : ''}`}
                    onClick={() => setArea('inside_dhaka')}
                  >
                    <strong style={{ display: 'block', fontSize: 13.5 }}>Inside Dhaka</strong>
                    <span style={{ fontSize: 12, color: '#6f6461' }}>৳70 · 1–2 days</span>
                  </button>
                  <button
                    type="button"
                    className={`area-card ${area === 'outside_dhaka' ? 'is-active' : ''}`}
                    onClick={() => setArea('outside_dhaka')}
                  >
                    <strong style={{ display: 'block', fontSize: 13.5 }}>Outside Dhaka</strong>
                    <span style={{ fontSize: 12, color: '#6f6461' }}>৳120 · 2–4 days</span>
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="chk-address">Delivery address *</label>
                <textarea
                  id="chk-address"
                  className="textarea"
                  rows={2}
                  required
                  placeholder="House, road, area, city"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="chk-note">Order note (optional)</label>
                <input
                  id="chk-note"
                  className="input"
                  placeholder="Preferred call time or delivery note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              {onlineAvailable && (
                <div className="field">
                  <label>Payment method *</label>
                  <div className="pay-method-cards" role="radiogroup" aria-label="Payment method">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'cod'}
                      className={`area-card pay-method-card ${paymentMethod === 'cod' ? 'is-active' : ''}`}
                      onClick={() => setPaymentMethod('cod')}
                    >
                      <Truck size={18} />
                      <span>
                        <strong>Cash on Delivery</strong>
                        <small>Pay the courier when your order arrives</small>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'online'}
                      className={`area-card pay-method-card ${paymentMethod === 'online' ? 'is-active' : ''}`}
                      onClick={() => setPaymentMethod('online')}
                    >
                      <CreditCard size={18} />
                      <span>
                        <strong>Pay online</strong>
                        <small>bKash, Nagad, Rocket, card or internet banking</small>
                      </span>
                    </button>
                  </div>
                  {/* Not shown with the local payment simulation: the payment page itself says it is one. */}
                  {payOnline && paymentConfig?.mode !== 'simulation' && (
                    <div className="pay-method-note">
                      <span className="pay-method-note-line">
                        <ShieldCheck size={14} /> You will pay on the secure SSLCOMMERZ page and come back here.
                      </span>
                      {testPaymentLabel(paymentConfig?.mode) && (
                        <span className="pay-test-badge">{testPaymentLabel(paymentConfig.mode)}</span>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12, marginTop: 8 }}>
                <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#6f6461', marginBottom: 8 }}>
                  Order summary ({bag.length} {bag.length === 1 ? 'item' : 'items'})
                </div>
                {bag.map((i) => (
                  <div
                    key={i.key}
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}
                  >
                    <span>
                      {i.name} ({i.variantLabel}) × {i.quantity}
                    </span>
                    <span>{formatTaka(i.price * i.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="drawer-foot">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span>Delivery</span>
                <span>{formatTaka(deliveryFee)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 600, marginBottom: 14 }}>
                <span>Total · {payOnline ? 'Pay online now' : 'Cash on delivery'}</span>
                <span style={{ color: 'var(--wine)' }}>{formatTaka(grandTotal)}</span>
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                <button type="submit" className="btn btn-wine" disabled={submitting || redirecting}>
                  {redirecting
                    ? 'Opening secure payment…'
                    : submitting
                      ? payOnline
                        ? 'Starting payment…'
                        : 'Placing order...'
                      : payOnline
                        ? `Pay ${formatTaka(grandTotal)} securely`
                        : 'Place order'}
                </button>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setDrawerView('bag')}
                  >
                    Back to bag
                  </button>
                  <a
                    href={whatsappSummaryUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* CONFIRMED VIEW */}
        {drawerView === 'success' && lastOrder && (
          <div className="drawer-body" style={{ textAlign: 'center', paddingTop: 42 }}>
            <CheckCircle2 size={44} color="#8b2f39" style={{ margin: '0 auto 14px' }} />
            <div className="eyebrow no-line">Cash on Delivery</div>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 28,
                color: 'var(--wine)',
                margin: '8px 0 8px'
              }}
            >
              Thank you, {lastOrder.customerName}
            </h3>
            <p style={{ color: '#414141', fontSize: 14.5, margin: '0 0 18px' }}>
              Your order has been received and is queued for confirmation.
            </p>

            <div
              style={{
                background: 'var(--cream)',
                border: '1px solid var(--line-strong)',
                padding: 18,
                textAlign: 'left',
                marginBottom: 22
              }}
            >
              <div style={{ fontSize: 12, color: '#6f6461', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
                Order number
              </div>
              <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--wine)', marginBottom: 10 }}>
                {lastOrder.orderNumber}
              </div>
              <div style={{ fontSize: 13.5, display: 'grid', gap: 4 }}>
                <span>Phone: {lastOrder.phone}</span>
                <span>Address: {lastOrder.address}</span>
                <span>
                  Total payable on delivery: <strong>{formatTaka(lastOrder.total)}</strong>
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              <Link to={`/account/orders/${lastOrder.orderNumber}`} className="btn btn-wine" onClick={closeBag}>
                View my order
              </Link>
              <button type="button" className="btn btn-outline" onClick={closeBag}>
                Continue shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
