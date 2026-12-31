import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Banknote, MessageCircle, Truck } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka, useStore } from '../context/ShoppingCartContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import WasPrice from '../components/WasPrice.jsx';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToBag } = useStore();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImage, setActiveImage] = useState('');
  const [selectedVariant, setSelectedVariant] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setLoading(true);
    setError('');
    api
      .getProduct(slug)
      .then((res) => {
        const p = res.product;
        setProduct(p);
        setRelated(res.related || []);
        setActiveImage(p.images?.[0] || '/images/prod-cleanser-gel.jpg');
        const firstAvail = (p.variants || []).find((v) => v.stock > 0) || p.variants?.[0];
        setSelectedVariant(firstAvail?.label || '');
        setQty(1);
      })
      .catch((err) => setError(err.message || 'Product not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="wrap" style={{ padding: '72px 20px', textAlign: 'center', color: 'var(--muted)' }}>
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="wrap" style={{ padding: '72px 20px', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)' }}>Product not found</h2>
        <p style={{ color: 'var(--muted)' }}>{error}</p>
        <Link to="/shop" className="btn btn-wine" style={{ marginTop: 12 }}>
          Back to shop
        </Link>
      </div>
    );
  }

  const variants = product.variants || [];
  const activeVar = variants.find((v) => v.label === selectedVariant) || variants[0];
  const outOfStock = !activeVar || activeVar.stock <= 0;

  return (
    <div className="wrap">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/shop">Skincare</Link>
        <span>/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
        <span>/</span>
        <span>{product.name}</span>
      </nav>

      <div className="pdp">
        <div className="pdp-gallery">
          <img src={activeImage} alt={product.name} className="pdp-main-img" />
          {(product.images || []).length > 1 && (
            <div className="pdp-thumbs">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  className={`pdp-thumb ${activeImage === img ? 'is-active' : ''}`}
                  onClick={() => setActiveImage(img)}
                >
                  <img src={img} alt={`${product.name} view ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="buybox">
          <div className="eyebrow no-line">
            {product.brand} · {product.category}
            {product.isBestSeller ? ' · Best Seller' : ''}
          </div>
          <h1>{product.name}</h1>

          {product.shortSummary && (
            <p style={{ margin: '0 0 12px', color: 'var(--ink-soft)', fontSize: 15.5 }}>
              {product.shortSummary}
            </p>
          )}

          <div className="pdp-price">
            {activeVar ? formatTaka(activeVar.price) : ''}
            <WasPrice variant={activeVar} percent={product.discountPercent} />
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 18 }}>
            {outOfStock
              ? 'Currently out of stock'
              : `In stock (${activeVar.stock} available) · Cash on delivery available`}
          </div>

          <div
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: 'var(--muted)'
            }}
          >
            Select Size
          </div>
          <div className="variant-grid" role="radiogroup" aria-label="Product size">
            {variants.map((v) => (
              <button
                key={v.label}
                type="button"
                className={`variant-tile ${activeVar?.label === v.label ? 'is-active' : ''}`}
                onClick={() => {
                  setSelectedVariant(v.label);
                  setQty(1);
                }}
              >
                <strong>{v.label}</strong>
                <span>{v.stock > 0 ? formatTaka(v.price) : 'Out of stock'}</span>
              </button>
            ))}
          </div>

          <div className="buy-row">
            <div className="qty-stepper">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                −
              </button>
              <span>{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(activeVar?.stock || 1, q + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn btn-wine"
              disabled={outOfStock}
              onClick={() => addToBag(product, activeVar.label, qty, { openDrawer: true })}
            >
              Add to bag
            </button>
          </div>

          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%' }}
            disabled={outOfStock}
            onClick={() =>
              addToBag(product, activeVar.label, qty, { openDrawer: true, goCheckout: true })
            }
          >
            Buy now
          </button>

          {product.description && (
            <p style={{ marginTop: 22, color: 'var(--ink-soft)', fontSize: 14.5 }}>
              {product.description}
            </p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
            {(product.skinTypes || []).map((st) => (
              <Link key={st} to={`/shop?skinType=${encodeURIComponent(st)}`} className="pill-btn">
                {st} Skin
              </Link>
            ))}
            {(product.concerns || []).map((c) => (
              <Link key={c} to={`/shop?concern=${encodeURIComponent(c)}`} className="pill-btn">
                {c}
              </Link>
            ))}
          </div>

          <div className="assurance">
            <div className="assurance-row">
              <Truck size={18} color="#8b2f39" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Delivery across Bangladesh</strong>
                <div style={{ color: 'var(--muted)' }}>
                  Inside Dhaka: ৳70 (1–2 days) · Outside Dhaka: ৳120 (2–4 days)
                </div>
              </div>
            </div>
            <div className="assurance-row">
              <Banknote size={18} color="#8b2f39" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Cash on delivery</strong>
                <div style={{ color: 'var(--muted)' }}>
                  Pay comfortably in cash when your parcel arrives at your doorstep.
                </div>
              </div>
            </div>
            <div className="assurance-row">
              <MessageCircle size={18} color="#8b2f39" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Routine question?</strong>
                <div style={{ color: 'var(--muted)' }}>
                  <a
                    href={`https://wa.me/8801900000000?text=${encodeURIComponent(
                      `Hi Skinora, I have a question about ${product.name}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ textDecoration: 'underline' }}
                  >
                    Ask our skincare desk on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3-COLUMN HAIRLINE FORMULATION BREAKDOWN (matching reference PDP details section) */}
      {(product.keyActives || product.benefits || product.howToUse) && (
        <section className="pdp-breakdown" aria-label="Formulation breakdown">
          <div className="eyebrow" style={{ marginBottom: 20 }}>
            Formulation Breakdown
          </div>
          <div className="breakdown-grid">
            <div className="breakdown-col">
              <div className="breakdown-sub">What’s Inside</div>
              <h3>Key Actives</h3>
              <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14.5 }}>
                {product.keyActives || 'Dermatologist-tested gentle base'}
              </p>
            </div>
            <div className="breakdown-col">
              <div className="breakdown-sub">Why It Works</div>
              <h3>Skin Benefits</h3>
              <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14.5 }}>
                {product.benefits || product.shortSummary}
              </p>
            </div>
            <div className="breakdown-col">
              <div className="breakdown-sub">AM / PM Ritual</div>
              <h3>How to Use</h3>
              <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14.5 }}>
                {product.howToUse || 'Apply cleanly as part of your daily routine.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section style={{ paddingBottom: 72 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 24
            }}
          >
            <div>
              <div className="eyebrow">More to discover</div>
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  color: 'var(--wine)',
                  fontSize: 30,
                  margin: '6px 0 0',
                  fontWeight: 500
                }}
              >
                You may also like
              </h2>
            </div>
            <Link to="/shop" className="text-link">
              View all <ArrowRight size={13} />
            </Link>
          </div>
          <div className="grid-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
