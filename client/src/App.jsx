import React from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { StoreProvider, useStore } from './context/ShoppingCartContext.jsx';
import { CustomerAuthProvider } from './context/CustomerAuthContext.jsx';
import WebsiteHeader from './components/WebsiteHeader.jsx';
import WebsiteFooter from './components/WebsiteFooter.jsx';
import ShoppingCartAndCheckout from './components/ShoppingCartAndCheckout.jsx';
import ProductQuickView from './components/ProductQuickView.jsx';
import AiChatBox from './components/AiChatBox.jsx';
import HomePage from './pages/HomePage.jsx';
import ShopProductListPage from './pages/ShopProductListPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import OrderTrackingPage from './pages/OrderTrackingPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import AdminDashboard from './admin/AdminDashboard.jsx';
import CustomerLoginPage from './pages/CustomerLoginPage.jsx';
import CustomerRegisterPage from './pages/CustomerRegisterPage.jsx';
import CustomerAccountPage from './pages/CustomerAccountPage.jsx';
import PaymentResultPage from './pages/PaymentResultPage.jsx';

// Scroll to top on every route navigation
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const timer = setTimeout(() => {
        const el = document.querySelector(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      return () => clearTimeout(timer);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="wrap" style={{ padding: '80px 20px', textAlign: 'center' }}>
      <div className="eyebrow no-line" style={{ justifyContent: 'center' }}>404</div>
      <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', fontSize: 'clamp(32px,5vw,52px)', margin: '10px 0 14px' }}>
        Page not found
      </h1>
      <p style={{ color: 'var(--muted)', maxWidth: 480, margin: '0 auto 28px' }}>
        The page you're looking for doesn't exist. Explore Skinora's skincare collection instead.
      </p>
      <Link to="/" className="btn btn-wine">Back to home</Link>
    </div>
  );
}

function Shell() {
  const { toast } = useStore();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <ScrollToTop />
      <WebsiteHeader />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopProductListPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/orders" element={<OrderTrackingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<CustomerLoginPage />} />
          <Route path="/register" element={<CustomerRegisterPage />} />
          <Route path="/account" element={<CustomerAccountPage section="profile" />} />
          <Route path="/account/orders" element={<CustomerAccountPage section="orders" />} />
          <Route path="/account/orders/:orderNumber" element={<CustomerAccountPage section="order" />} />
          <Route path="/payment/result" element={<PaymentResultPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <WebsiteFooter />
      <ShoppingCartAndCheckout />
      <ProductQuickView />
      <AiChatBox />
      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CustomerAuthProvider>
        <StoreProvider>
          <Shell />
        </StoreProvider>
      </CustomerAuthProvider>
    </BrowserRouter>
  );
}
