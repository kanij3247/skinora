import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { formatTaka, useStore } from '../context/ShoppingCartContext.jsx';
import WasPrice from './WasPrice.jsx';

export default function ProductQuickView() {
  const { quickViewProduct, setQuickViewProduct, addToBag } = useStore();
  const [selectedVariant, setSelectedVariant] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (quickViewProduct?.variants?.length) {
      const firstAvail =
        quickViewProduct.variants.find((v) => v.stock > 0) || quickViewProduct.variants[0];
      setSelectedVariant(firstAvail.label);
      setQty(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const activeVar =
    (product.variants || []).find((v) => v.label === selectedVariant) || product.variants?.[0];

  const handleAdd = () => {
    if (!activeVar || activeVar.stock <= 0) return;
    addToBag(product, activeVar.label, qty, { openDrawer: true });
    setQuickViewProduct(null);
  };

  return (
    <div className="backdrop is-center" onClick={() => setQuickViewProduct(null)}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close quick view"
          onClick={() => setQuickViewProduct(null)}
          style={{ position: 'absolute', top: 14, right: 14 }}
        >
          <X size={20} />
        </button>

        <div className="qv-grid">
          <img
            src={product.images?.[0] || '/images/prod-cleanser-gel.jpg'}
            alt={product.name}
          />
          <div>
            <div className="eyebrow no-line">
              {product.brand} · {product.category}
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                color: 'var(--wine)',
                margin: '8px 0 10px',
                fontSize: 26,
                lineHeight: 1.2
              }}
            >
              {product.name}
            </h2>
            <p style={{ margin: '0 0 14px', color: '#414141', fontSize: 14.5 }}>
              {product.shortSummary || product.description}
            </p>
            <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 14 }}>
              {activeVar ? formatTaka(activeVar.price) : ''}
              <WasPrice variant={activeVar} percent={product.discountPercent} />
            </div>

            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#6f6461' }}>
              Select Size
            </div>
            <div className="variant-grid">
              {(product.variants || []).map((v) => (
                <button
                  key={v.label}
                  type="button"
                  className={`variant-tile ${activeVar?.label === v.label ? 'is-active' : ''}`}
                  disabled={v.stock <= 0}
                  onClick={() => setSelectedVariant(v.label)}
                >
                  <strong>{v.label}</strong>
                  <span>{v.stock <= 0 ? 'Out' : formatTaka(v.price)}</span>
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
                  onClick={() => setQty((q) => Math.min(activeVar?.stock || 10, q + 1))}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="btn btn-wine"
                disabled={!activeVar || activeVar.stock <= 0}
                onClick={handleAdd}
              >
                Add to bag
              </button>
            </div>

            <div style={{ marginTop: 16 }}>
              <Link
                to={`/product/${product.slug}`}
                className="text-link"
                onClick={() => setQuickViewProduct(null)}
              >
                View full details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
