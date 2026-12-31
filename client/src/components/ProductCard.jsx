import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { formatTaka, useStore } from '../context/ShoppingCartContext.jsx';

export default function ProductCard({ product }) {
  const { addToBag, setQuickViewProduct } = useStore();
  const [sizeOpen, setSizeOpen] = useState(false);

  const variants = product.variants || [];
  const totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
  const outOfStock = totalStock <= 0;
  const minPrice =
    product.minPrice !== undefined
      ? product.minPrice
      : variants.length
      ? Math.min(...variants.map((v) => v.price))
      : 0;
  const hasMultiplePrices = new Set(variants.map((v) => v.price)).size > 1;
  // Discount set in Admin Dashboard → Products (prices from the server are already reduced)
  const discount = !outOfStock && product.discountPercent > 0 ? product.discountPercent : 0;
  const primaryImage = product.images?.[0] || '/images/prod-cleanser-gel.jpg';

  const handleQuickAddPick = (variant) => {
    addToBag(product, variant.label, 1, { openDrawer: true });
    setSizeOpen(false);
  };

  return (
    <article className="pcard">
      <div className="pcard-media">
        {(product.isBestSeller || product.isNewArrival || discount > 0) && (
          <div className="pcard-badges">
            {product.isBestSeller && <span className="pcard-badge">Best Seller</span>}
            {!product.isBestSeller && product.isNewArrival && (
              <span className="pcard-badge is-new">New</span>
            )}
            {discount > 0 && <span className="pcard-badge is-sale">{discount}% off</span>}
          </div>
        )}

        <Link to={`/product/${product.slug}`} style={{ display: 'block', height: '100%' }}>
          <img
            src={primaryImage}
            alt={product.name}
            className="primary-img"
            loading="lazy"
          />
        </Link>

        {!sizeOpen && (
          <>
            <div className="pcard-tools">
              <button
                type="button"
                className="pcard-tool-btn"
                onClick={() => setQuickViewProduct(product)}
              >
                Quick view
              </button>
              {outOfStock ? (
                <Link to={`/product/${product.slug}`} className="pcard-tool-btn" style={{ textAlign: 'center' }}>
                  Details
                </Link>
              ) : (
                <button
                  type="button"
                  className="pcard-tool-btn"
                  onClick={() => {
                    if (variants.length === 1) {
                      handleQuickAddPick(variants[0]);
                    } else {
                      setSizeOpen(true);
                    }
                  }}
                >
                  Quick add
                </button>
              )}
            </div>

            {!outOfStock && (
              <button
                type="button"
                className="pcard-mobile-add"
                aria-label={`Quick add ${product.name}`}
                onClick={() => {
                  if (variants.length === 1) handleQuickAddPick(variants[0]);
                  else setSizeOpen(true);
                }}
              >
                <Plus size={16} />
              </button>
            )}
          </>
        )}

        {sizeOpen && (
          <div className="pcard-sizes">
            <div className="pcard-sizes-head">
              <span>Select size</span>
              <button
                type="button"
                onClick={() => setSizeOpen(false)}
                style={{ background: 'transparent', border: 0, padding: 2 }}
                aria-label="Close size options"
              >
                <X size={15} />
              </button>
            </div>
            <div className="pcard-sizes-pills">
              {variants.map((v) => (
                <button
                  key={v.label}
                  type="button"
                  className="size-pill"
                  disabled={v.stock <= 0}
                  onClick={() => handleQuickAddPick(v)}
                >
                  <strong>{v.label}</strong>
                  <span>{v.stock <= 0 ? 'Out' : formatTaka(v.price)}</span>
                </button>
              ))}
            </div>
            <Link to={`/product/${product.slug}`} className="text-link" style={{ fontSize: 11 }}>
              View full details
            </Link>
          </div>
        )}
      </div>

      <div className="pcard-info">
        <div className="pcard-meta">
          {product.brand} · {product.category}
        </div>
        <h3 className="pcard-title">
          <Link to={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="pcard-price">
          {outOfStock ? (
            'Out of stock'
          ) : (
            <>
              {`${hasMultiplePrices ? 'From ' : ''}${formatTaka(minPrice)}`}
              {discount > 0 && product.regularMinPrice > minPrice && (
                <s className="price-was">{formatTaka(product.regularMinPrice)}</s>
              )}
            </>
          )}
        </div>
        {variants.length > 0 && (
          <div className="pcard-variants-line">
            {variants.map((v) => v.label).join(' · ')}
          </div>
        )}
      </div>
    </article>
  );
}
