import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Package, Plus, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka, useStore } from '../context/ShoppingCartContext.jsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';

const ANNOUNCEMENTS = [
  'Delivery charge: ৳70 inside Dhaka · ৳120 outside Dhaka',
  'Cash on delivery across Bangladesh',
  '100% Authentic Skincare · Easy online ordering'
];

const POPULAR_SEARCH_TAGS = [
  { label: 'Best Sellers', to: '/shop?bestSeller=true' },
  { label: 'New Arrivals', to: '/shop?newArrival=true' },
  { label: 'Cleanser', to: '/shop?category=Cleanser' },
  { label: 'Serum', to: '/shop?category=Serum' },
  { label: 'Moisturizer', to: '/shop?category=Moisturizer' },
  { label: 'Sunscreen', to: '/shop?category=Sunscreen' },
  { label: 'Brightening', to: '/shop?concern=Brightening' },
  { label: 'Hydration', to: '/shop?concern=Hydration' }
];

export default function WebsiteHeader() {
  const { bagCount, openBag } = useStore();
  const { customer } = useCustomerAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [announceIdx, setAnnounceIdx] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [activeMega, setActiveMega] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState('shop');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [featuredMega, setFeaturedMega] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnounceIdx((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setActiveMega(null);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    api
      .getProducts({ bestSeller: 'true' })
      .then((res) => setFeaturedMega((res.products || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => {
      api
        .getProducts(searchQuery.trim() ? { q: searchQuery.trim() } : { bestSeller: 'true' })
        .then((res) => setSearchResults((res.products || []).slice(0, 4)))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(t);
  }, [searchQuery, searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <>
      <div className="announce-bar" role="region" aria-label="Store information">
        <span>{ANNOUNCEMENTS[announceIdx]}</span>
      </div>

      <header
        className={`site-header ${scrolled ? 'is-scrolled' : ''}`}
        onMouseLeave={() => setActiveMega(null)}
      >
        <div className="wrap header-inner">
          <div className="mobile-left-controls">
            <button
              type="button"
              className="icon-btn"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={21} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Search skincare"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={19} strokeWidth={1.6} />
            </button>
          </div>

          <Link to="/" className="logo-link" aria-label="Skinora Home">
            <span className="logo-word">SKINORA</span>
            <span className="logo-tag">BECAUSE REAL MATTERS</span>
          </Link>

          <nav className="main-nav" aria-label="Main navigation">
            <div className="nav-item" onMouseEnter={() => setActiveMega('shop')}>
              <Link
                to="/shop"
                className={`nav-link ${location.pathname === '/shop' ? 'is-active' : ''}`}
              >
                Shop <ChevronDown size={13} />
              </Link>
            </div>
            <div className="nav-item" onMouseEnter={() => setActiveMega('categories')}>
              <Link to="/shop?category=Cleanser" className="nav-link">
                Categories <ChevronDown size={13} />
              </Link>
            </div>
            <div className="nav-item" onMouseEnter={() => setActiveMega('concerns')}>
              <Link to="/shop?concern=Hydration" className="nav-link">
                Concerns <ChevronDown size={13} />
              </Link>
            </div>
            <div className="nav-item" onMouseEnter={() => setActiveMega(null)}>
              <Link
                to="/contact"
                className={`nav-link ${location.pathname === '/contact' ? 'is-active' : ''}`}
              >
                Contact
              </Link>
            </div>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn desktop-orders-btn"
              aria-label="Search skincare"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={19} strokeWidth={1.6} />
            </button>
            <Link
              to="/orders"
              className="icon-btn desktop-orders-btn"
              aria-label="My orders and tracking"
              title="Track order & help"
            >
              <Package size={19} strokeWidth={1.6} />
            </Link>
            <Link
              to={customer ? '/account' : '/login'}
              className={`icon-btn account-btn${customer ? ' is-signed-in' : ''}`}
              aria-label={customer ? 'My account' : 'Log in or create an account'}
              title={customer ? `My account (${customer.name})` : 'Log in / Register'}
            >
              <UserRound size={19} strokeWidth={1.6} />
              {customer && <span className="account-dot" aria-hidden="true" />}
            </Link>
            <button
              type="button"
              className="icon-btn"
              aria-label="Shopping bag"
              onClick={() => openBag('bag')}
            >
              <ShoppingBag size={19} strokeWidth={1.6} />
              {bagCount > 0 && <span className="bag-badge">{bagCount}</span>}
            </button>
          </div>
        </div>

        {/* Desktop Hover Mega-Menu */}
        {activeMega && (
          <div className="mega-panel" onMouseLeave={() => setActiveMega(null)}>
            <div className="wrap mega-grid">
              {activeMega === 'shop' && (
                <>
                  <div className="mega-col">
                    <h4>Shop</h4>
                    <ul>
                      <li><Link to="/shop">All Skincare</Link></li>
                      <li><Link to="/shop?bestSeller=true">Best Sellers</Link></li>
                      <li><Link to="/shop?newArrival=true">New Arrivals</Link></li>
                      <li><Link to="/shop?featured=true">Featured Products</Link></li>
                    </ul>
                  </div>
                  <div className="mega-col">
                    <h4>Routine Steps</h4>
                    <ul>
                      <li><Link to="/shop?routineStep=Cleanse">Step 1 · Cleanse</Link></li>
                      <li><Link to="/shop?routineStep=Treat">Step 2 · Treat</Link></li>
                      <li><Link to="/shop?routineStep=Moisturize">Step 3 · Moisturize</Link></li>
                      <li><Link to="/shop?routineStep=Protect">Step 4 · Protect</Link></li>
                    </ul>
                  </div>
                  <div className="mega-col">
                    <h4>Help & Care</h4>
                    <ul>
                      <li><Link to="/orders">Order Tracking</Link></li>
                      <li><Link to="/orders#shipping">Delivery & Payment</Link></li>
                      <li><Link to="/about">Our Story</Link></li>
                      <li><Link to="/contact">Contact Us</Link></li>
                    </ul>
                  </div>
                </>
              )}

              {activeMega === 'categories' && (
                <>
                  <div className="mega-col">
                    <h4>Daily Essentials</h4>
                    <ul>
                      <li><Link to="/shop?category=Cleanser">Cleansers</Link></li>
                      <li><Link to="/shop?category=Toner">Toners & Essences</Link></li>
                      <li><Link to="/shop?category=Moisturizer">Moisturizers</Link></li>
                      <li><Link to="/shop?category=Sunscreen">Sunscreens</Link></li>
                    </ul>
                  </div>
                  <div className="mega-col">
                    <h4>Targeted Care</h4>
                    <ul>
                      <li><Link to="/shop?category=Serum">Serums & Ampoules</Link></li>
                      <li><Link to="/shop?category=Eye+Care">Eye Care</Link></li>
                      <li><Link to="/shop?category=Exfoliant+%26+Mask">Exfoliants & Masks</Link></li>
                    </ul>
                  </div>
                  <div className="mega-col">
                    <h4>Curated Brands</h4>
                    <ul>
                      <li><Link to="/shop?brand=COSRX">COSRX</Link></li>
                      <li><Link to="/shop?brand=Anua">Anua</Link></li>
                      <li><Link to="/shop?brand=Beauty+of+Joseon">Beauty of Joseon</Link></li>
                      <li><Link to="/shop?brand=SKIN1004">SKIN1004</Link></li>
                      <li><Link to="/shop?brand=Dr.Althea">Dr.Althea</Link></li>
                    </ul>
                  </div>
                </>
              )}

              {activeMega === 'concerns' && (
                <>
                  <div className="mega-col">
                    <h4>Skin Concerns</h4>
                    <ul>
                      <li><Link to="/shop?concern=Hydration">Hydration</Link></li>
                      <li><Link to="/shop?concern=Brightening">Brightening</Link></li>
                      <li><Link to="/shop?concern=Acne+%26+Blemishes">Acne & Blemishes</Link></li>
                      <li><Link to="/shop?concern=Barrier+Repair">Barrier Repair</Link></li>
                      <li><Link to="/shop?concern=Anti-Aging">Anti-Aging</Link></li>
                      <li><Link to="/shop?concern=Soothing">Soothing</Link></li>
                    </ul>
                  </div>
                  <div className="mega-col">
                    <h4>Skin Types</h4>
                    <ul>
                      <li><Link to="/shop?skinType=Oily">Oily Skin</Link></li>
                      <li><Link to="/shop?skinType=Dry">Dry Skin</Link></li>
                      <li><Link to="/shop?skinType=Combination">Combination Skin</Link></li>
                      <li><Link to="/shop?skinType=Sensitive">Sensitive Skin</Link></li>
                      <li><Link to="/shop?skinType=Normal">Normal Skin</Link></li>
                    </ul>
                  </div>
                  <div className="mega-col">
                    <h4>Price Guide</h4>
                    <ul>
                      <li><Link to="/shop?priceBucket=under_1000">Under ৳1,000</Link></li>
                      <li><Link to="/shop?priceBucket=1000_1499">৳1,000 – ৳1,499</Link></li>
                      <li><Link to="/shop?priceBucket=1500_1999">৳1,500 – ৳1,999</Link></li>
                    </ul>
                  </div>
                </>
              )}

              <div className="mega-featured">
                {featuredMega.slice(0, 2).map((item) => (
                  <Link key={item._id} to={`/product/${item.slug}`} className="mega-card">
                    <img src={item.images?.[0] || '/images/prod-cleanser-gel.jpg'} alt={item.name} />
                    <div className="mega-card-title">{item.name}</div>
                    <div className="mega-card-price">From {formatTaka(item.minPrice)}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div className="search-overlay" onClick={() => setSearchOpen(false)}>
          <div className="search-panel" onClick={(e) => e.stopPropagation()}>
            <div className="wrap">
              <form className="search-bar-row" onSubmit={handleSearchSubmit}>
                <Search size={19} color="#6f6461" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search cleansers, niacinamide, sunscreen, ceramides..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button type="submit" className="btn btn-wine btn-sm">
                  Search
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                >
                  <X size={20} />
                </button>
              </form>

              <div className="search-pills">
                {POPULAR_SEARCH_TAGS.map((tag) => (
                  <Link
                    key={tag.label}
                    to={tag.to}
                    className="pill-btn"
                    onClick={() => setSearchOpen(false)}
                  >
                    {tag.label}
                  </Link>
                ))}
              </div>

              <div style={{ marginTop: 22 }}>
                <div className="eyebrow no-line" style={{ marginBottom: 10 }}>
                  {searchQuery.trim() ? 'Matching Skincare' : 'Best Sellers'}
                </div>
                <div className="search-results-grid">
                  {searchResults.map((p) => (
                    <Link
                      key={p._id}
                      to={`/product/${p.slug}`}
                      className="search-mini-card"
                      onClick={() => setSearchOpen(false)}
                    >
                      <img src={p.images?.[0] || '/images/prod-cleanser-gel.jpg'} alt={p.name} />
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 500, lineHeight: 1.25 }}>
                          {p.name}
                        </div>
                        <div style={{ fontSize: 12, color: '#6f6461', marginTop: 3 }}>
                          {p.brand} · From {formatTaka(p.minPrice)}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Left Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="backdrop is-left" onClick={() => setMobileMenuOpen(false)}>
          <div className="drawer" style={{ maxWidth: 360 }} onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <div>
                <span className="logo-word" style={{ fontSize: 20 }}>SKINORA</span>
                <div style={{ fontSize: 9, letterSpacing: '0.2em', color: '#6f6461' }}>
                  BECAUSE REAL MATTERS
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="drawer-body" style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
              {[
                {
                  id: 'shop',
                  title: 'Shop',
                  links: [
                    ['All Skincare', '/shop'],
                    ['Best Sellers', '/shop?bestSeller=true'],
                    ['New Arrivals', '/shop?newArrival=true']
                  ]
                },
                {
                  id: 'categories',
                  title: 'Categories',
                  links: [
                    ['Cleansers', '/shop?category=Cleanser'],
                    ['Toners', '/shop?category=Toner'],
                    ['Serums', '/shop?category=Serum'],
                    ['Moisturizers', '/shop?category=Moisturizer'],
                    ['Sunscreens', '/shop?category=Sunscreen'],
                    ['Eye Care', '/shop?category=Eye+Care']
                  ]
                },
                {
                  id: 'concerns',
                  title: 'Skin Concerns',
                  links: [
                    ['Hydration', '/shop?concern=Hydration'],
                    ['Brightening', '/shop?concern=Brightening'],
                    ['Acne & Blemishes', '/shop?concern=Acne+%26+Blemishes'],
                    ['Barrier Repair', '/shop?concern=Barrier+Repair'],
                    ['Sensitive Skin', '/shop?skinType=Sensitive']
                  ]
                }
              ].map((sec) => (
                <div key={sec.id} style={{ borderBottom: '1px solid #ecdfd6', paddingBottom: 12 }}>
                  <button
                    type="button"
                    onClick={() => setMobileAccordion(mobileAccordion === sec.id ? '' : sec.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'transparent',
                      border: 0,
                      padding: '6px 0',
                      fontSize: 15,
                      fontWeight: 500,
                      color: '#8b2f39'
                    }}
                  >
                    <span>{sec.title}</span>
                    <Plus size={16} />
                  </button>
                  {mobileAccordion === sec.id && (
                    <div style={{ display: 'grid', gap: 8, paddingTop: 8, paddingLeft: 10 }}>
                      {sec.links.map(([label, to]) => (
                        <Link key={label} to={to} style={{ fontSize: 14, color: '#414141' }}>
                          {label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div style={{ display: 'grid', gap: 10, paddingTop: 6 }}>
                <Link to="/about">Our Story</Link>
                {customer ? (
                  <>
                    <Link to="/account">My Account</Link>
                    <Link to="/account/orders">My Orders</Link>
                  </>
                ) : (
                  <Link to="/login">Log in / Create account</Link>
                )}
                <Link to="/orders">Order Tracking & Help</Link>
                <Link to="/contact">Contact Us</Link>
                <Link to="/admin" style={{ color: '#6f6461', fontSize: 13 }}>
                  Admin Dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
