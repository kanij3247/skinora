import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Edit2, LogOut, Percent, Plus, Trash2, Upload, X } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka } from '../context/ShoppingCartContext.jsx';
import HomepageBannerManagement from './HomepageBannerManagement.jsx';
import HeroBannerManagement from './HeroBannerManagement.jsx';
import SalesReport from './SalesReport.jsx';
import { PaymentBadge, isOnlineOrder, onlineProvider, paidWith } from '../utils/paymentHelpers.jsx';

/**
 * Homepage Banners tab — TEMPORARILY HIDDEN (9 December 2026).
 * The banner editor (HomepageBannerManagement.jsx), the /api/banners and /api/admin/banners routes,
 * the Banner model, saved banners and uploaded images are all kept unchanged.
 * To bring the tab back, change this to `true`.
 */
const SHOW_HOMEPAGE_BANNERS_TAB = false;
import ProductImageManagement, {
  itemsFromUrls,
  releaseItems,
  resolveImageItems
} from './ProductImageManagement.jsx';

const sectionHeadStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  marginBottom: 14
};

const dangerBtnStyle = { color: '#8b2029', borderColor: '#dca7ad' };

const CATEGORIES = [
  'Cleanser',
  'Toner',
  'Serum',
  'Moisturizer',
  'Sunscreen',
  'Eye Care',
  'Exfoliant & Mask'
];
const ROUTINE_STEPS = ['Cleanse', 'Tone', 'Treat', 'Moisturize', 'Protect'];
const SKIN_TYPES = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'];
const CONCERNS = [
  'Hydration',
  'Brightening',
  'Acne & Blemishes',
  'Barrier Repair',
  'Anti-Aging',
  'Soothing',
  'Sun Protection'
];
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  brand: 'Skinora Lab',
  category: 'Serum',
  routineStep: 'Treat',
  featuredGroup: 'treatments',
  shortSummary: '',
  description: '',
  images: ['/images/prod-serum-vitc.jpg'],
  variants: [{ label: '30ml', price: 1250, stock: 20, sku: '' }],
  discountPercent: 0,
  skinTypes: ['Normal', 'Combination'],
  concerns: ['Hydration'],
  keyActives: '',
  benefits: '',
  howToUse: '',
  isBestSeller: false,
  isNewArrival: true,
  isFeatured: false,
  isActive: true
};

/** Price after a discount, rounded to whole taka (the server calculates it the same way). */
const salePrice = (price, percent) =>
  percent > 0 ? Math.round((Number(price) * (100 - percent)) / 100) : Number(price);

/** Text under the Discount box: what customers will pay for each size. */
const discountHelp = (form) => {
  const raw = String(form.discountPercent ?? '').trim();
  const pct = raw === '' ? 0 : Number(raw);
  if (!Number.isInteger(pct) || pct < 0 || pct > 90) return 'Please use a whole number from 0 to 90.';
  if (pct === 0) return 'No discount: customers pay the prices above. Type e.g. 15 for 15% off every size.';
  const sizes = form.variants
    .filter((v) => String(v.price).trim() !== '' && Number(v.price) >= 0)
    .map((v) => `${v.label || 'Size'} ${formatTaka(salePrice(v.price, pct))} (was ${formatTaka(v.price)})`);
  return `${pct}% off. Customers pay: ${sizes.join(' · ')}. The prices above stay saved as the regular prices.`;
};

/** "৳520", or "৳520 – ৳1,000" when the sizes have different prices (after the discount, if one is given). */
const priceRange = (variants = [], percent = 0) => {
  if (!variants.length) return '—';
  const prices = variants.map((v) => salePrice(v.price, percent));
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  return low === high ? formatTaka(low) : `${formatTaka(low)} – ${formatTaka(high)}`;
};

/** The usual names plus every other name a product already has, e.g. a category the admin added earlier. */
const namesInUse = (usual, products, field) => {
  const used = products.map((p) => p[field]).filter(Boolean);
  // If a product spells a usual name differently ("tone"), show the product's spelling, not both
  const spelled = usual.map((u) => (used.includes(u) ? u : used.find((n) => n.toLowerCase() === u.toLowerCase()) || u));
  return [...new Set([...spelled, ...used])];
};

/** The name as it will be saved: without extra spaces, and "toner" becomes "Toner" if that one already exists. */
const tidyName = (typed, names) => {
  const name = typed.replace(/\s+/g, ' ').trim();
  return names.find((n) => n.toLowerCase() === name.toLowerCase()) || name;
};

/** Category / Routine Step in the product form: choose one, or pick "+ Add new" at the bottom and type a new name. */
function ChooseOrAdd({ what, choices, value, onChange }) {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <select
        className="select"
        aria-label={what}
        value={adding ? '+new' : value}
        onChange={(e) => {
          const isNew = e.target.value === '+new';
          setAdding(isNew);
          onChange(isNew ? '' : e.target.value);
        }}
      >
        {choices.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
        <option value="+new">+ Add new {what}</option>
      </select>
      {adding && (
        <input
          className="input"
          autoFocus
          required
          maxLength={40}
          placeholder={`Type the new ${what}`}
          aria-label={`New ${what}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </>
  );
}

/** "Delete category" under the Category box: its products move to the category chosen here. */
function DeleteCategory({ name, count, others, onDeleted }) {
  const [open, setOpen] = useState(false);
  const [moveTo, setMoveTo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    setBusy(true);
    try {
      await api.admin.deleteCategory(name, moveTo);
      await onDeleted(moveTo);
    } catch (err) {
      alert(err.message || 'Could not delete the category.');
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="category-delete-link" onClick={() => setOpen(true)}>
        <Trash2 size={13} /> Delete category "{name}"
      </button>
    );
  }
  return (
    <div className="admin-alert is-error category-delete">
      <span>
        {count} {count === 1 ? 'product has' : 'products have'} the category "{name}". Move {count === 1 ? 'it' : 'them'} to:
      </span>
      <select className="select" aria-label="Move the products to" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
        <option value="" disabled>Choose a category</option>
        {others.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <div>
        <button type="button" className="btn btn-wine btn-sm" disabled={!moveTo || busy} onClick={handleDelete}>
          {busy ? 'Deleting...' : 'Delete'}
        </button>
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [token, setToken] = useState(() => localStorage.getItem('skinora_admin_token') || '');
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState('overview'); // overview | products | orders | report | hero | inbox
  // The hero banner editor stays open in the background after its first visit, so unsaved edits survive tab switches.
  const [heroVisited, setHeroVisited] = useState(false);
  useEffect(() => {
    if (tab === 'hero') setHeroVisited(true);
  }, [tab]);
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState('All');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  // Product images being edited (saved paths + newly chosen files with local previews)
  const [imageItems, setImageItems] = useState([]);
  const [savingProduct, setSavingProduct] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [meRes, stRes, prRes, orRes, msgRes] = await Promise.all([
        api.me(),
        api.admin.getStats(),
        api.admin.getProducts(),
        api.admin.getOrders(orderFilter),
        api.admin.getMessages()
      ]);
      setUser(meRes.user);
      setStats(stRes);
      setProducts(prRes.products || []);
      setOrders(orRes.orders || []);
      setMessages(msgRes.messages || []);
    } catch {
      localStorage.removeItem('skinora_admin_token');
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadDashboard();
    }
  }, [token]);

  useEffect(() => {
    if (token && user) {
      api.admin.getOrders(orderFilter).then((res) => setOrders(res.orders || []));
    }
  }, [orderFilter]);

  // Look for new low-stock products every minute while the dashboard is open
  useEffect(() => {
    if (!token || !user) return undefined;
    const timer = setInterval(() => {
      Promise.all([api.admin.getStats(), api.admin.getProducts()])
        .then(([st, pr]) => {
          setStats(st);
          setProducts(pr.products || []);
        })
        .catch(() => {}); // e.g. the server is restarting: try again next minute
    }, 60000);
    return () => clearInterval(timer);
  }, [token, user]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await api.login(loginForm.email, loginForm.password);
      localStorage.setItem('skinora_admin_token', res.token);
      setToken(res.token);
      setUser(res.user);
    } catch (err) {
      setLoginError(err.message || 'Login failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('skinora_admin_token');
    setToken('');
    setUser(null);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setProductForm(EMPTY_PRODUCT);
    releaseItems(imageItems);
    setImageItems(itemsFromUrls(EMPTY_PRODUCT.images));
    setProductModalOpen(true);
  };

  const closeProductModal = () => {
    if (savingProduct) return;
    releaseItems(imageItems);
    setImageItems([]);
    setProductModalOpen(false);
  };

  const openEditModal = (p) => {
    setEditingId(p._id);
    setProductForm({
      name: p.name || '',
      slug: p.slug || '',
      brand: p.brand || '',
      category: p.category || 'Serum',
      routineStep: p.routineStep || 'Treat',
      featuredGroup: p.featuredGroup || 'essentials',
      shortSummary: p.shortSummary || '',
      description: p.description || '',
      images: p.images?.length ? p.images : ['/images/prod-cleanser-gel.jpg'],
      // stockBefore: the stock when this window was opened, so orders placed meanwhile are not overwritten
      variants: p.variants?.length ? p.variants.map((v) => ({ ...v, stockBefore: v.stock })) : [{ label: '50ml', price: 950, stock: 10, sku: '' }],
      skinTypes: p.skinTypes || [],
      concerns: p.concerns || [],
      keyActives: p.keyActives || '',
      benefits: p.benefits || '',
      howToUse: p.howToUse || '',
      isBestSeller: Boolean(p.isBestSeller),
      isNewArrival: Boolean(p.isNewArrival),
      isFeatured: Boolean(p.isFeatured),
      isActive: p.isActive !== false,
      discountPercent: p.discountPercent || 0
    });
    releaseItems(imageItems);
    setImageItems(itemsFromUrls(p.images || []));
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      // Upload newly chosen images to server/uploads/products/, then save their paths in order
      const images = await resolveImageItems(imageItems, (file) =>
        api.admin.uploadImage(file, 'products')
      );
      const others = products.filter((p) => p._id !== editingId);
      const payload = {
        ...productForm,
        category: tidyName(productForm.category, namesInUse(CATEGORIES, others, 'category')),
        routineStep: tidyName(productForm.routineStep, namesInUse(ROUTINE_STEPS, others, 'routineStep')),
        discountPercent: String(productForm.discountPercent ?? '').trim() === '' ? 0 : Number(productForm.discountPercent),
        images,
        variants: productForm.variants.map((v) => ({
          ...v,
          // an empty box stays empty: the server asks for a value instead of saving 0
          price: v.price === '' ? '' : Number(v.price),
          stock: v.stock === '' ? '' : Number(v.stock)
        }))
      };
      if (editingId) {
        await api.admin.updateProduct(editingId, payload);
      } else {
        await api.admin.createProduct(payload);
      }
      releaseItems(imageItems);
      setImageItems([]);
      setProductModalOpen(false);
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Could not save product');
      if (err.status === 409) loadDashboard(); // the stock changed meanwhile: show the current numbers
    } finally {
      setSavingProduct(false);
    }
  };

  // Give, change or remove a product's discount straight from the product list
  const handleQuickDiscount = async (p) => {
    const current = p.discountPercent || 0;
    const typed = window.prompt(
      `Discount for "${p.name}" in percent (0 to 90).\n\nType 0 to remove the discount.`,
      String(current)
    );
    if (typed === null) return;
    const value = typed.trim() === '' ? 0 : Number(typed.trim());
    if (!Number.isInteger(value) || value < 0 || value > 90) {
      alert('Please type a whole number from 0 to 90 (0 = no discount). Nothing was changed.');
      return;
    }
    if (value === current) return;
    try {
      await api.admin.updateProduct(p._id, { discountPercent: value });
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Could not change the discount.');
    }
  };

  // Category in the product form: how many products have it, and what happens after it was deleted
  const categoryCount = products.filter((p) => p.category === productForm.category).length;
  const handleCategoryDeleted = async (moveTo) => {
    setProductForm((form) => ({ ...form, category: moveTo }));
    await loadDashboard();
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}" from Skinora catalog?`)) return;
    await api.admin.deleteProduct(id);
    await loadDashboard();
  };

  // ---- Inbox: manual deletion of customer messages (always asks first) ----
  const [deletingKey, setDeletingKey] = useState('');

  const handleDeleteMessage = async (m) => {
    const ok = window.confirm(
      `Delete the message from "${m.name}" (subject: ${m.subject})?\n\nThis permanently removes it and cannot be undone.`
    );
    if (!ok) return;
    setDeletingKey(`msg-${m._id}`);
    try {
      await api.admin.deleteMessage(m._id);
      setMessages((prev) => prev.filter((x) => x._id !== m._id));
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Could not delete the message.');
    } finally {
      setDeletingKey('');
    }
  };

  const handleDeleteAllMessages = async () => {
    const count = messages.length;
    const label = 'customer messages';
    if (count === 0) return;

    // Step 1: normal confirmation
    const first = window.confirm(
      `Delete ALL ${count} ${label}?\n\nThis permanently removes every one of them and cannot be undone.`
    );
    if (!first) return;

    // Step 2: type DELETE to confirm
    const typed = window.prompt(
      `Second confirmation.\n\nType DELETE (in capital letters) to permanently delete all ${count} ${label}.`
    );
    if (typed === null) return;
    if (typed.trim() !== 'DELETE') {
      alert('Nothing was deleted: the text you typed was not DELETE.');
      return;
    }

    setDeletingKey('all-messages');
    try {
      const res = await api.admin.deleteAllMessages();
      setMessages([]);
      await loadDashboard();
      alert(`Deleted ${res.deletedCount} ${label}.`);
    } catch (err) {
      alert(err.message || `Could not delete the ${label}.`);
    } finally {
      setDeletingKey('');
    }
  };

  const handleOrderStatus = async (id, status) => {
    const order = orders.find((o) => o._id === id);
    if (status === 'Cancelled' && order?.paymentStatus === 'Paid') {
      const ok = window.confirm(
        `Order ${order.orderNumber} was already PAID online.\n\n${order.payment?.mode === 'simulation' ? 'This was a simulated payment, so there is no money to refund.' : 'Cancelling does not refund the customer automatically — you would need to refund it from the SSLCOMMERZ merchant panel.'}\n\nCancel the order anyway?`
      );
      if (!ok) return;
    }
    try {
      await api.admin.updateOrderStatus(id, status);
    } catch (err) {
      alert(err.message || 'Could not change the order status.');
    }
    await loadDashboard();
  };

  // Online orders: ask SSLCOMMERZ again whether the customer paid (e.g. they closed the browser before returning)
  const [checkingPaymentId, setCheckingPaymentId] = useState('');
  const handleCheckPayment = async (id) => {
    setCheckingPaymentId(id);
    try {
      const res = await api.admin.checkPayment(id);
      alert(res.message);
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Could not check the payment.');
    } finally {
      setCheckingPaymentId('');
    }
  };

  const toggleArr = (field, val) => {
    setProductForm((prev) => {
      const list = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(val) ? list.filter((x) => x !== val) : [...list, val]
      };
    });
  };

  if (!token || !user) {
    return (
      <div className="wrap" style={{ padding: '64px 20px', maxWidth: 460 }}>
        <div style={{ background: 'var(--cream)', border: '1px solid var(--line-strong)', padding: 32 }}>
          <div className="eyebrow">Skinora Management</div>
          <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '8px 0 18px', fontSize: 30 }}>
            Admin Dashboard
          </h1>

          {loginError && (
            <div style={{ background: '#f8e3e5', border: '1px solid #dca7ad', padding: 10, marginBottom: 14, fontSize: 13 }}>
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="adm-email">Admin email</label>
              <input
                id="adm-email"
                type="email"
                className="input"
                required
                placeholder="admin@skinora.com"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="adm-pass">Password</label>
              <input
                id="adm-pass"
                type="password"
                className="input"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-wine" style={{ width: '100%' }}>
              Sign into dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap admin-shell">
      <div className="admin-header">
        <div>
          <div className="eyebrow">Skinora Operations</div>
          <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '6px 0 0', fontSize: 32 }}>
            Admin Dashboard
          </h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <Link to="/" className="btn btn-outline btn-sm">
            View Storefront
          </Link>
          <button type="button" className="btn btn-wine btn-sm" onClick={openCreateModal}>
            <Plus size={14} /> Add Product
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>

      <div className="tabs-row" style={{ justifyContent: 'flex-start' }}>
        {[
          ['overview', 'Overview'],
          ['products', `Products (${products.length})`],
          ['orders', `Orders (${orders.length})`],
          ['report', 'AI Report'],
          ['hero', 'Homepage Hero Banner'],
          ['banners', 'Homepage Banners'],
          ['inbox', `Inbox (${messages.length})`]
        ]
          .filter(([k]) => k !== 'banners' || SHOW_HOMEPAGE_BANNERS_TAB)
          .map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={`tab-chip ${tab === k ? 'is-active' : ''}`}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {stats?.lowStock?.length > 0 && (
        <div className="admin-alert is-warn low-stock-alert" role="status">
          <strong>
            <AlertTriangle size={15} /> Low stock
          </strong>
          <ul>
            {stats.lowStock.map((s) => {
              const product = products.find((p) => p._id === s.productId);
              return (
                <li key={`${s.productId}-${s.variantLabel}`}>
                  <span>
                    {s.name} ({s.variantLabel}): <b>{s.stock > 0 ? `only ${s.stock} left` : 'out of stock'}</b>
                  </span>
                  {product && (
                    <button type="button" onClick={() => openEditModal(product)}>
                      Update stock
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {loading && !stats ? (
        <div style={{ padding: 40, color: 'var(--muted)' }}>Loading dashboard...</div>
      ) : (
        <>
          {/* OVERVIEW TAB */}
          {tab === 'overview' && stats && (
            <div>
              <div className="admin-kpi-grid">
                <div className="kpi-card">
                  <span>Total Revenue</span>
                  <strong>{formatTaka(stats.totalRevenue)}</strong>
                </div>
                <div className="kpi-card">
                  <span>Total Orders</span>
                  <strong>{stats.totalOrders}</strong>
                </div>
                <div className="kpi-card">
                  <span>Pending Orders</span>
                  <strong>{stats.pendingOrders}</strong>
                </div>
              </div>

              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', marginBottom: 14 }}>
                Recent Orders
              </h3>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Area</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stats.recentOrders || []).map((o) => (
                      <tr key={o._id}>
                        <td><strong>{o.orderNumber}</strong></td>
                        <td>
                          {o.customerName}
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{o.phone}</div>
                        </td>
                        <td>{o.area === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}</td>
                        <td><strong>{formatTaka(o.total)}</strong></td>
                        <td><PaymentBadge order={o} /></td>
                        <td>
                          <span
                            className={`status-badge ${
                              o.status === 'Delivered'
                                ? 'is-delivered'
                                : o.status === 'Pending'
                                ? 'is-pending'
                                : o.status === 'Cancelled'
                                ? 'is-cancelled'
                                : ''
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Step</th>
                    <th>Price</th>
                    <th>Total Stock</th>
                    <th>Badges</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={p.images?.[0] || '/images/prod-cleanser-gel.jpg'}
                            alt={p.name}
                            style={{ width: 42, height: 42, objectFit: 'cover', background: 'var(--sand)' }}
                          />
                          <div>
                            <strong>{p.name}</strong>
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td>{p.routineStep}</td>
                      <td>
                        {p.discountPercent > 0 ? (
                          <>
                            <div>{priceRange(p.variants, p.discountPercent)}</div>
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                              <s>{priceRange(p.variants)}</s> ·{' '}
                              <strong style={{ color: 'var(--wine)' }}>{p.discountPercent}% off</strong>
                            </div>
                          </>
                        ) : (
                          priceRange(p.variants)
                        )}
                      </td>
                      <td>{p.totalStock}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {p.isBestSeller && <span className="status-badge is-pending">Best</span>}
                          {p.isNewArrival && <span className="status-badge">New</span>}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEditModal(p)}
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            title="Give, change or remove a discount"
                            onClick={() => handleQuickDiscount(p)}
                          >
                            <Percent size={13} /> Discount
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleDeleteProduct(p._id, p.name)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {['All', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`pill-btn ${orderFilter === st ? 'is-active' : ''}`}
                    onClick={() => setOrderFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o._id}>
                        <td>
                          <strong>{o.orderNumber}</strong>
                          <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                            {new Date(o.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td>
                          <strong>{o.customerName}</strong> ({o.phone})
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{o.address}</div>
                          {o.customer ? (
                            <div className="admin-account-line" title="Customer account that placed this order">
                              Account: {o.customer.name} · {o.customer.email}
                              {o.customer.phone ? ` · ${o.customer.phone}` : ''}
                            </div>
                          ) : (
                            <div className="admin-account-line is-guest">
                              {o.customer === null ? 'Account deleted' : 'Guest order (before customer accounts)'}
                            </div>
                          )}
                        </td>
                        <td>
                          {o.items.map((it, i) => (
                            <div key={i} style={{ fontSize: 12.5 }}>
                              {it.name} ({it.variantLabel}) × {it.quantity}
                            </div>
                          ))}
                        </td>
                        <td><strong>{formatTaka(o.total)}</strong></td>
                        <td className="admin-payment-cell">
                          <div style={{ fontSize: 12.5 }}>{isOnlineOrder(o) ? `Online (${onlineProvider(o)})` : 'Cash on Delivery'}</div>
                          <PaymentBadge order={o} />
                          {isOnlineOrder(o) && (
                            <div className="admin-payment-meta">
                              {o.payment?.mode === 'sandbox' && <span className="pay-test-badge is-small">Test</span>}
                              {o.payment?.mode === 'simulation' && <span className="pay-test-badge is-small">Simulation</span>}
                              {paidWith(o) && <div>{paidWith(o)}</div>}
                              {o.payment?.bankTranId && <div title="Bank transaction ID">Bank ref: {o.payment.bankTranId}</div>}
                              {o.payment?.tranId && <div title="Transaction ID">Txn: {o.payment.tranId}</div>}
                              {o.payment?.failedReason && o.paymentStatus !== 'Paid' && <div className="img-warn">{o.payment.failedReason}</div>}
                              {o.payment?.note && <div className="img-warn">{o.payment.note}</div>}
                              {o.paymentStatus === 'Paid' && o.status === 'Cancelled' && !o.payment?.note && (
                                <div className="img-warn">Paid but cancelled — refund needed</div>
                              )}
                              {o.paymentStatus === 'Pending' && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  style={{ marginTop: 6 }}
                                  disabled={checkingPaymentId === o._id}
                                  onClick={() => handleCheckPayment(o._id)}
                                >
                                  {checkingPaymentId === o._id ? 'Checking…' : 'Check payment'}
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        <td>
                          <select
                            className="sort-select"
                            value={o.status}
                            onChange={(e) => handleOrderStatus(o._id, e.target.value)}
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          {o.status === 'Cancelled' && o.cancelledBy === 'customer' && (
                            <div style={{ fontSize: 12, color: '#8b2029', marginTop: 4 }}>Cancelled by customer</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* AI REPORT TAB — stays in the background, so a finished report is still there after a look at another tab */}
          <div hidden={tab !== 'report'}>
            <SalesReport />
          </div>

          {/* HOMEPAGE BANNER MANAGEMENT TAB (hidden while SHOW_HOMEPAGE_BANNERS_TAB is false) */}
          {SHOW_HOMEPAGE_BANNERS_TAB && tab === 'banners' && <HomepageBannerManagement />}

          {/* HOMEPAGE HERO BANNER TAB — the ONE banner at the top of the homepage */}
          {heroVisited && (
            <div hidden={tab !== 'hero'}>
              <HeroBannerManagement />
            </div>
          )}

          {/* INBOX TAB (customer messages from the Contact page) */}
          {tab === 'inbox' && (
            <div style={{ display: 'grid', gap: 32 }}>
              <div>
                <div style={sectionHeadStyle}>
                  <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: 0 }}>
                    Customer Messages ({messages.length})
                  </h3>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={dangerBtnStyle}
                    disabled={messages.length === 0 || Boolean(deletingKey)}
                    onClick={handleDeleteAllMessages}
                  >
                    <Trash2 size={14} />{' '}
                    {deletingKey === 'all-messages' ? 'Deleting...' : 'Delete all messages'}
                  </button>
                </div>
                {messages.length === 0 && (
                  <p style={{ color: 'var(--muted)', fontSize: 14 }}>No customer messages.</p>
                )}
                <div className="admin-table-wrap" style={{ display: messages.length ? undefined : 'none' }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Sender</th>
                        <th>Subject</th>
                        <th>Message</th>
                        <th>Status</th>
                        <th>Delete</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((m) => (
                        <tr key={m._id}>
                          <td>
                            <strong>{m.name}</strong>
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                              {m.phone || m.email}
                            </div>
                          </td>
                          <td>{m.subject}</td>
                          <td style={{ maxWidth: 380 }}>{m.message}</td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={async () => {
                                await api.admin.updateMessageStatus(
                                  m._id,
                                  m.status === 'New' ? 'Resolved' : 'New'
                                );
                                loadDashboard();
                              }}
                            >
                              {m.status}
                            </button>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={dangerBtnStyle}
                              aria-label={`Delete message from ${m.name}`}
                              title="Delete this message"
                              disabled={Boolean(deletingKey)}
                              onClick={() => handleDeleteMessage(m)}
                            >
                              <Trash2 size={14} />
                              {deletingKey === `msg-${m._id}` ? ' Deleting...' : ' Delete'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}
        </>
      )}

      {/* CREATE / EDIT PRODUCT MODAL */}
      {productModalOpen && (
        <div className="backdrop is-center" onClick={closeProductModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: 0 }}>
                {editingId ? 'Edit Skincare Product' : 'Add Skincare Product'}
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={closeProductModal}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'start' }}>
                <div className="field">
                  <label>Product Name *</label>
                  <input
                    className="input"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Brand *</label>
                  <input
                    className="input"
                    required
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Category</label>
                  <ChooseOrAdd
                    what="category"
                    choices={namesInUse(CATEGORIES, products, 'category')}
                    value={productForm.category}
                    onChange={(category) => setProductForm({ ...productForm, category })}
                  />
                  {categoryCount > 0 && (
                    <DeleteCategory
                      key={productForm.category}
                      name={productForm.category}
                      count={categoryCount}
                      others={namesInUse(CATEGORIES, products, 'category').filter((c) => c !== productForm.category)}
                      onDeleted={handleCategoryDeleted}
                    />
                  )}
                </div>
                <div className="field">
                  <label>Routine Step</label>
                  <ChooseOrAdd
                    what="routine step"
                    choices={namesInUse(ROUTINE_STEPS, products, 'routineStep')}
                    value={productForm.routineStep}
                    onChange={(routineStep) => setProductForm({ ...productForm, routineStep })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Short Summary</label>
                <input
                  className="input"
                  value={productForm.shortSummary}
                  onChange={(e) => setProductForm({ ...productForm, shortSummary: e.target.value })}
                />
              </div>

              <div className="field">
                <label>Product Images</label>
                <ProductImageManagement items={imageItems} onChange={setImageItems} disabled={savingProduct} />
              </div>

              <div className="field">
                <label>Variants (Size, Price ৳, Stock)</label>
                {productForm.variants.map((v, idx) => (
                  <div
                    key={idx}
                    style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}
                  >
                    <input
                      className="input"
                      placeholder="Size e.g. 50ml"
                      required
                      value={v.label}
                      onChange={(e) => {
                        const next = [...productForm.variants];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setProductForm({ ...productForm, variants: next });
                      }}
                    />
                    <input
                      type="number"
                      className="input"
                      placeholder="Price ৳"
                      aria-label="Price in taka"
                      required
                      min="0"
                      step="any"
                      value={v.price}
                      onChange={(e) => {
                        const next = [...productForm.variants];
                        next[idx] = { ...next[idx], price: e.target.value };
                        setProductForm({ ...productForm, variants: next });
                      }}
                    />
                    <input
                      type="number"
                      className="input"
                      placeholder="Stock"
                      aria-label="Stock"
                      required
                      min="0"
                      step="1"
                      value={v.stock}
                      onChange={(e) => {
                        const next = [...productForm.variants];
                        next[idx] = { ...next[idx], stock: e.target.value };
                        setProductForm({ ...productForm, variants: next });
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={productForm.variants.length <= 1}
                      onClick={() =>
                        setProductForm({
                          ...productForm,
                          variants: productForm.variants.filter((_, i) => i !== idx)
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="text-link"
                  style={{ fontSize: 11, width: 'fit-content' }}
                  onClick={() =>
                    setProductForm({
                      ...productForm,
                      variants: [...productForm.variants, { label: '100ml', price: 1450, stock: 15 }]
                    })
                  }
                >
                  + Add size variant
                </button>
              </div>

              <div className="field">
                <label htmlFor="product-discount">Discount (%)</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    id="product-discount"
                    type="number"
                    className="input"
                    style={{ maxWidth: 140 }}
                    min="0"
                    max="90"
                    step="1"
                    placeholder="0"
                    value={productForm.discountPercent}
                    onChange={(e) => setProductForm({ ...productForm, discountPercent: e.target.value })}
                  />
                  {Number(productForm.discountPercent) > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setProductForm({ ...productForm, discountPercent: 0 })}
                    >
                      Remove discount
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>{discountHelp(productForm)}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>
                    Skin Types
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {SKIN_TYPES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`pill-btn ${productForm.skinTypes.includes(st) ? 'is-active' : ''}`}
                        onClick={() => toggleArr('skinTypes', st)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>
                    Concerns
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {CONCERNS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`pill-btn ${productForm.concerns.includes(c) ? 'is-active' : ''}`}
                        onClick={() => toggleArr('concerns', c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Key Actives</label>
                  <input
                    className="input"
                    value={productForm.keyActives}
                    onChange={(e) => setProductForm({ ...productForm, keyActives: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Skin Benefits</label>
                  <input
                    className="input"
                    value={productForm.benefits}
                    onChange={(e) => setProductForm({ ...productForm, benefits: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>How to Use</label>
                  <input
                    className="input"
                    value={productForm.howToUse}
                    onChange={(e) => setProductForm({ ...productForm, howToUse: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginBottom: 18, fontSize: 13.5 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={productForm.isBestSeller}
                    onChange={(e) => setProductForm({ ...productForm, isBestSeller: e.target.checked })}
                  />
                  Best Seller
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={productForm.isNewArrival}
                    onChange={(e) => setProductForm({ ...productForm, isNewArrival: e.target.checked })}
                  />
                  New Arrival
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })}
                  />
                  Featured
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={closeProductModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-wine" disabled={savingProduct}>
                  {savingProduct ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
