import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, LogOut, Package, UserRound } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { formatTaka, useStore } from '../context/ShoppingCartContext.jsx';
import { FieldError, FormMessage, PasswordInput } from '../components/CustomerAuthParts.jsx';
import { ORDER_STEPS, formatDate, normalizeBdPhone, passwordProblem } from '../utils/customerAccountHelpers.js';
import { PaymentBadge, paidWith } from '../utils/paymentHelpers.jsx';

/**
 * Customer account — only for logged-in customers.
 *   /account                       My Profile (details, change password)
 *   /account/orders                My Orders
 *   /account/orders/:orderNumber   Order details
 * The server only ever returns THIS customer's own details and orders.
 */
export default function CustomerAccountPage({ section = 'profile' }) {
  const { customer, authReady, logout } = useCustomerAuth();
  const { showToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (authReady && !customer) {
      navigate(`/login?from=${encodeURIComponent(location.pathname)}`, { replace: true });
    }
  }, [authReady, customer, location.pathname, navigate]);

  if (!authReady || !customer) {
    return <div className="wrap" style={{ padding: '80px 20px', color: 'var(--muted)' }}>Loading your account...</div>;
  }

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
    showToast('You have been logged out. Your bag is saved in your account.');
  };

  const sectionTitle = section === 'profile' ? 'My Profile' : section === 'orders' ? 'My Orders' : 'Order Details';

  return (
    <div className="wrap account-page">
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/account">My Account</Link>
        <span>/</span>
        <span>{sectionTitle}</span>
      </nav>

      <div className="page-head">
        <div className="eyebrow">My Account</div>
        <h1>Hello, {customer.name.split(' ')[0]}</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>{customer.email}</p>
      </div>

      <div className="account-layout">
        <nav className="account-nav" aria-label="Account sections">
          <NavLink to="/account" end className={({ isActive }) => `account-nav-link${isActive ? ' is-active' : ''}`}>
            <UserRound size={16} strokeWidth={1.6} /> My Profile
          </NavLink>
          <NavLink to="/account/orders" className={({ isActive }) => `account-nav-link${isActive ? ' is-active' : ''}`}>
            <Package size={16} strokeWidth={1.6} /> My Orders
          </NavLink>
          <button type="button" className="account-nav-link account-logout" onClick={handleLogout}>
            <LogOut size={16} strokeWidth={1.6} /> Log out
          </button>
        </nav>

        <div className="account-content">
          {section === 'profile' && <ProfileSection />}
          {section === 'orders' && <OrdersSection />}
          {section === 'order' && <OrderDetailsSection />}
        </div>
      </div>
    </div>
  );
}

/* ---------------- My Profile ---------------- */
function ProfileSection() {
  const { customer, setCustomer } = useCustomerAuth();
  const [form, setForm] = useState({ name: customer.name, phone: customer.phone });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [pwSaving, setPwSaving] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Please enter your full name.';
    if (!normalizeBdPhone(form.phone)) errs.phone = 'Enter a valid Bangladesh mobile number, e.g. 01712345678.';
    setErrors(errs);
    setMsg({ type: '', text: '' });
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const res = await api.customer.updateProfile({ name: form.name.trim(), phone: normalizeBdPhone(form.phone) });
      setCustomer(res.customer);
      setForm({ name: res.customer.name, phone: res.customer.phone });
      setMsg({ type: 'success', text: res.message });
    } catch (err) {
      setErrors(err.errors || {});
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!pw.currentPassword) errs.currentPassword = 'Please enter your current password.';
    const p = passwordProblem(pw.newPassword);
    if (p) errs.newPassword = p;
    if (pw.newPassword !== pw.confirmPassword) errs.confirmPassword = 'Passwords do not match.';
    setPwErrors(errs);
    setPwMsg({ type: '', text: '' });
    if (Object.keys(errs).length) return;
    setPwSaving(true);
    try {
      const res = await api.customer.changePassword(pw);
      setPw({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg({ type: 'success', text: res.message });
    } catch (err) {
      setPwErrors(err.errors || {});
      setPwMsg({ type: 'error', text: err.message });
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <>
      <section className="account-card">
        <h2 className="account-card-title">Personal details</h2>
        <form onSubmit={saveProfile} noValidate>
          <FormMessage type={msg.type || 'error'}>{msg.text}</FormMessage>
          <div className="field">
            <label htmlFor="acc-email">Email address</label>
            <input id="acc-email" className="input" value={customer.email} readOnly disabled />
          </div>
          <div className="auth-two-col">
            <div className="field">
              <label htmlFor="acc-name">Full name</label>
              <input
                id="acc-name"
                className={`input${errors.name ? ' is-invalid' : ''}`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                autoComplete="name"
              />
              <FieldError text={errors.name} />
            </div>
            <div className="field">
              <label htmlFor="acc-phone">Mobile number</label>
              <input
                id="acc-phone"
                className={`input${errors.phone ? ' is-invalid' : ''}`}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                type="tel"
                autoComplete="tel"
              />
              <FieldError text={errors.phone} />
            </div>
          </div>
          <div className="account-meta">Member since {formatDate(customer.createdAt)}</div>
          <button type="submit" className="btn btn-wine btn-sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save details'}
          </button>
        </form>
      </section>

      <section className="account-card">
        <h2 className="account-card-title">Change password</h2>
        <form onSubmit={changePassword} noValidate>
          <FormMessage type={pwMsg.type || 'error'}>{pwMsg.text}</FormMessage>
          <div className="field">
            <label htmlFor="acc-pw-current">Current password</label>
            <PasswordInput
              id="acc-pw-current"
              autoComplete="current-password"
              value={pw.currentPassword}
              onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
              invalid={Boolean(pwErrors.currentPassword)}
            />
            <FieldError text={pwErrors.currentPassword} />
          </div>
          <div className="auth-two-col">
            <div className="field">
              <label htmlFor="acc-pw-new">New password</label>
              <PasswordInput
                id="acc-pw-new"
                autoComplete="new-password"
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                invalid={Boolean(pwErrors.newPassword)}
              />
              <FieldError text={pwErrors.newPassword} />
            </div>
            <div className="field">
              <label htmlFor="acc-pw-confirm">Confirm new password</label>
              <PasswordInput
                id="acc-pw-confirm"
                autoComplete="new-password"
                value={pw.confirmPassword}
                onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })}
                invalid={Boolean(pwErrors.confirmPassword)}
              />
              <FieldError text={pwErrors.confirmPassword} />
            </div>
          </div>
          <button type="submit" className="btn btn-outline btn-sm" disabled={pwSaving}>
            {pwSaving ? 'Changing...' : 'Change password'}
          </button>
        </form>
      </section>
    </>
  );
}

/* ---------------- My Orders ---------------- */
function StatusPill({ status }) {
  return <span className={`order-status status-${String(status).toLowerCase()}`}>{status}</span>;
}

function OrdersSection() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.customer
      .getOrders()
      .then((res) => setOrders(res.orders || []))
      .catch((err) => setError(err.message || 'Could not load your orders.'));
  }, []);

  if (error) return <FormMessage>{error}</FormMessage>;
  if (!orders) return <div style={{ color: 'var(--muted)' }}>Loading your orders...</div>;
  if (orders.length === 0) {
    return (
      <section className="account-card account-empty">
        <Package size={34} strokeWidth={1.3} color="#a48a80" />
        <h2 className="account-card-title">No orders yet</h2>
        <p>When you place an order it will appear here with its delivery status.</p>
        <Link to="/shop" className="btn btn-wine btn-sm">
          Shop skincare
        </Link>
      </section>
    );
  }

  return (
    <div className="account-orders">
      {orders.map((o) => {
        const count = o.items.reduce((s, i) => s + i.quantity, 0);
        return (
          <Link key={o.orderNumber} to={`/account/orders/${o.orderNumber}`} className="account-order-row">
            <div>
              <div className="account-order-number">{o.orderNumber}</div>
              <div className="account-order-sub">
                {formatDate(o.createdAt)} · {count} {count === 1 ? 'item' : 'items'} · <PaymentBadge order={o} />
              </div>
            </div>
            <StatusPill status={o.status} />
            <strong className="account-order-total">{formatTaka(o.total)}</strong>
            <ChevronRight size={18} className="account-order-arrow" />
          </Link>
        );
      })}
    </div>
  );
}

/* ---------------- Order details ---------------- */
function OrderDetailsSection() {
  const { orderNumber } = useParams();
  const { showToast } = useStore();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    setOrder(null);
    setError('');
    setConfirmCancel(false);
    setCancelError('');
    api.customer
      .getOrder(orderNumber)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.status === 404 ? 'This order was not found in your account.' : err.message));
  }, [orderNumber]);

  const cancelOrder = async () => {
    setCancelling(true);
    setCancelError('');
    try {
      const res = await api.customer.cancelOrder(orderNumber);
      setOrder(res.order);
      showToast(res.message);
    } catch (err) {
      setCancelError(err.message || 'Could not cancel the order. Please try again.');
      // The status may have changed meanwhile (e.g. just packed): show the current one.
      api.customer.getOrder(orderNumber).then((res) => setOrder(res.order)).catch(() => {});
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  };

  if (error) {
    return (
      <section className="account-card">
        <FormMessage>{error}</FormMessage>
        <Link to="/account/orders" className="btn btn-outline btn-sm">
          Back to my orders
        </Link>
      </section>
    );
  }
  if (!order) return <div style={{ color: 'var(--muted)' }}>Loading order...</div>;

  const cancelled = order.status === 'Cancelled';
  const stepIndex = ORDER_STEPS.indexOf(order.status);

  return (
    <>
      <section className="account-card">
        <div className="account-order-head">
          <div>
            <div className="eyebrow no-line">Order</div>
            <h2 className="account-card-title" style={{ margin: '4px 0 2px' }}>{order.orderNumber}</h2>
            <div className="account-order-sub">
              Placed on {formatDate(order.createdAt)} · {order.paymentMethod} · <PaymentBadge order={order} />
              {order.paymentStatus === 'Paid' && paidWith(order) ? ` · ${paidWith(order)}` : ''}
              {order.payment?.mode === 'sandbox' ? ' · test payment' : ''}
              {order.payment?.mode === 'simulation' ? ' · simulated payment' : ''}
            </div>
          </div>
          <StatusPill status={order.status} />
        </div>

        {cancelled ? (
          <FormMessage>
            {order.cancelledBy === 'customer'
              ? 'You cancelled this order.'
              : ['Failed', 'Cancelled'].includes(order.paymentStatus)
              ? 'This order was cancelled because the online payment was not completed. No money was taken.'
              : 'This order was cancelled.'}
          </FormMessage>
        ) : order.paymentStatus === 'Pending' ? (
          <FormMessage type="info">
            We are waiting for the payment confirmation. If you completed the payment, it will show here shortly.
          </FormMessage>
        ) : (
          <ol className="order-progress" aria-label="Order progress">
            {ORDER_STEPS.map((s, i) => (
              <li key={s} className={i <= stepIndex ? 'is-done' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
                <span className="order-progress-dot" />
                <span>{s}</span>
              </li>
            ))}
          </ol>
        )}

        {cancelError && <div className="order-cancel"><FormMessage>{cancelError}</FormMessage></div>}
        {order.canCancel && (
          <div className="order-cancel">
            {confirmCancel ? (
              <>
                <span>Cancel this order? This cannot be undone.</span>
                <button type="button" className="btn btn-wine btn-sm" onClick={cancelOrder} disabled={cancelling}>
                  {cancelling ? 'Cancelling...' : 'Yes, cancel order'}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmCancel(false)} disabled={cancelling}>
                  Keep order
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmCancel(true)}>
                  Cancel order
                </button>
                <span>You can cancel until your order is packed.</span>
              </>
            )}
          </div>
        )}
      </section>

      <section className="account-card">
        <h2 className="account-card-title">Items</h2>
        {order.items.map((it, i) => (
          <div key={i} className="account-item">
            <img src={it.image || '/images/prod-cleanser-gel.jpg'} alt="" />
            <div>
              <div style={{ fontWeight: 500 }}>{it.name}</div>
              <div className="account-order-sub">
                {it.variantLabel} · {formatTaka(it.price)} × {it.quantity}
              </div>
            </div>
            <strong>{formatTaka(it.price * it.quantity)}</strong>
          </div>
        ))}
        <div className="account-totals">
          <div><span>Subtotal</span><span>{formatTaka(order.subtotal)}</span></div>
          <div><span>Delivery</span><span>{formatTaka(order.deliveryFee)}</span></div>
          <div className="account-grand"><span>Total · Cash on delivery</span><span>{formatTaka(order.total)}</span></div>
        </div>
      </section>

      <section className="account-card">
        <h2 className="account-card-title">Delivery</h2>
        <div className="account-delivery">
          <div><span>Name</span>{order.customerName}</div>
          <div><span>Mobile</span>{order.phone}</div>
          <div><span>Area</span>{order.area === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}</div>
          <div><span>Address</span>{order.address}</div>
          {order.note && <div><span>Note</span>{order.note}</div>}
        </div>
      </section>

      <Link to="/account/orders" className="auth-back">
        ← Back to my orders
      </Link>
    </>
  );
}
