import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';

export default function WebsiteFooter() {
  return (
    <>
      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <div className="logo-word" style={{ fontSize: 24 }}>SKINORA</div>
              <div
                style={{
                  fontSize: 10,
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase',
                  color: '#6f6461',
                  marginTop: 4,
                  marginBottom: 14
                }}
              >
                Because Real Matters
              </div>
              <p style={{ margin: '0 0 16px', maxWidth: 280, fontSize: 14, color: '#414141' }}>
                Authentic, thoughtfully explained skincare delivered nationwide across Bangladesh
                with Cash on Delivery.
              </p>
              <a
                href="https://wa.me/8801900000000"
                target="_blank"
                rel="noreferrer"
                className="text-link"
                style={{ fontSize: 11.5 }}
              >
                <MessageCircle size={14} /> WhatsApp Routine Desk
              </a>
            </div>

            <div className="footer-col">
              <h4>Shop</h4>
              <ul>
                <li><Link to="/shop">All Skincare</Link></li>
                <li><Link to="/shop?bestSeller=true">Best Sellers</Link></li>
                <li><Link to="/shop?newArrival=true">New Arrivals</Link></li>
                <li><Link to="/shop?featured=true">Featured Products</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Categories</h4>
              <ul>
                <li><Link to="/shop?category=Cleanser">Cleansers</Link></li>
                <li><Link to="/shop?category=Toner">Toners</Link></li>
                <li><Link to="/shop?category=Serum">Serums</Link></li>
                <li><Link to="/shop?category=Moisturizer">Moisturizers</Link></li>
                <li><Link to="/shop?category=Sunscreen">Sunscreens</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Support</h4>
              <ul>
                <li><Link to="/contact">Contact Us</Link></li>
                <li><Link to="/orders">Track Order</Link></li>
                <li><Link to="/orders#shipping">Shipping & Delivery</Link></li>
                <li><Link to="/orders#returns">Returns & Authenticity</Link></li>
                <li><Link to="/orders#faq">FAQ</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Skinora</h4>
              <ul>
                <li><Link to="/about">Our Story</Link></li>
                <li><Link to="/shop?concern=Hydration">Skin Concerns</Link></li>
                <li><Link to="/shop?skinType=Sensitive">Sensitive Skin Care</Link></li>
                <li><Link to="/admin">Admin Dashboard</Link></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 Skinora — Because Real Matters. All rights reserved.</span>
            <div style={{ display: 'flex', gap: 20 }}>
              <Link to="/orders#privacy">Privacy Policy</Link>
              <Link to="/orders#terms">Terms & Conditions</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
