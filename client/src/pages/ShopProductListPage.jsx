import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { api } from '../api/backendApi.js';
import ProductCard from '../components/ProductCard.jsx';

const SUB_NAV_PILLS = [
  { label: 'All Skincare', params: {} },
  { label: 'Best Sellers', params: { bestSeller: 'true' } },
  { label: 'New Arrivals', params: { newArrival: 'true' } },
  { label: 'Cleanser', params: { category: 'Cleanser' } },
  { label: 'Toner', params: { category: 'Toner' } },
  { label: 'Serum', params: { category: 'Serum' } },
  { label: 'Moisturizer', params: { category: 'Moisturizer' } },
  { label: 'Sunscreen', params: { category: 'Sunscreen' } },
  { label: 'Eye Care', params: { category: 'Eye Care' } }
];

const PRICE_BUCKETS = [
  { key: 'under_1000', label: 'Under ৳1,000' },
  { key: '1000_1499', label: '৳1,000 – ৳1,499' },
  { key: '1500_1999', label: '৳1,500 – ৳1,999' },
  { key: '2000_plus', label: '৳2,000 and above' }
];

export default function ShopProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [facets, setFacets] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const queryObj = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);

  useEffect(() => {
    setLoading(true);
    api
      .getProducts(queryObj)
      .then((res) => {
        setProducts(res.products || []);
        setFacets(res.facets || null);
      })
      .finally(() => setLoading(false));
  }, [queryObj]);

  const toggleMultiParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    const current = (next.get(key) || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.includes(value);
    const updated = exists ? current.filter((v) => v !== value) : [...current, value];
    if (updated.length) next.set(key, updated.join(','));
    else next.delete(key);
    setSearchParams(next);
  };

  const isMultiChecked = (key, value) => {
    const current = (searchParams.get(key) || '').split(',').map((s) => s.trim());
    return current.includes(value);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const activeChips = useMemo(() => {
    const chips = [];
    for (const [key, val] of searchParams.entries()) {
      if (key === 'sort') continue;
      if (key === 'bestSeller' && val === 'true') {
        chips.push({ key, val, label: 'Best Sellers' });
      } else if (key === 'newArrival' && val === 'true') {
        chips.push({ key, val, label: 'New Arrivals' });
      } else if (key === 'featured' && val === 'true') {
        chips.push({ key, val, label: 'Featured' });
      } else if (key === 'q') {
        chips.push({ key, val, label: `Search: "${val}"` });
      } else {
        val
          .split(',')
          .filter(Boolean)
          .forEach((v) => {
            const pretty =
              key === 'priceBucket'
                ? PRICE_BUCKETS.find((b) => b.key === v)?.label || v
                : v;
            chips.push({ key, val: v, label: pretty });
          });
      }
    }
    return chips;
  }, [searchParams]);

  const removeChip = (chip) => {
    const next = new URLSearchParams(searchParams);
    if (['bestSeller', 'newArrival', 'featured', 'q', 'featuredGroup', 'routineStep'].includes(chip.key)) {
      next.delete(chip.key);
    } else {
      const remaining = (next.get(chip.key) || '')
        .split(',')
        .filter((v) => v && v !== chip.val);
      if (remaining.length) next.set(chip.key, remaining.join(','));
      else next.delete(chip.key);
    }
    setSearchParams(next);
  };

  const pageTitle = useMemo(() => {
    if (queryObj.category) return queryObj.category;
    if (queryObj.concern) return queryObj.concern;
    if (queryObj.skinType) return `${queryObj.skinType} Skin`;
    if (queryObj.bestSeller === 'true') return 'Best Sellers';
    if (queryObj.newArrival === 'true') return 'New Arrivals';
    if (queryObj.q) return `Results for “${queryObj.q}”`;
    return 'All Skincare';
  }, [queryObj]);

  const renderFacets = () => (
    <div className="facets">
      <fieldset className="facet">
        <legend>Category</legend>
        <div className="facet-list">
          {Object.entries(facets?.categories || {}).map(([name, count]) => (
            <label key={name} className="facet-check">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={isMultiChecked('category', name)}
                  onChange={() => toggleMultiParam('category', name)}
                />
                {name}
              </span>
              <span className="facet-count">{count}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="facet">
        <legend>Routine Step</legend>
        <div className="facet-list">
          {Object.entries(facets?.routineSteps || {}).map(([name, count]) => (
            <label key={name} className="facet-check">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={isMultiChecked('routineStep', name)}
                  onChange={() => toggleMultiParam('routineStep', name)}
                />
                {name}
              </span>
              <span className="facet-count">{count}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="facet">
        <legend>Brand</legend>
        <div className="facet-list">
          {Object.entries(facets?.brands || {})
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([name, count]) => (
              <label key={name} className="facet-check">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={isMultiChecked('brand', name)}
                    onChange={() => toggleMultiParam('brand', name)}
                  />
                  {name}
                </span>
                <span className="facet-count">{count}</span>
              </label>
            ))}
        </div>
      </fieldset>

      <fieldset className="facet">
        <legend>Skin Type</legend>
        <div className="facet-list">
          {Object.entries(facets?.skinTypes || {}).map(([name, count]) => (
            <label key={name} className="facet-check">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={isMultiChecked('skinType', name)}
                  onChange={() => toggleMultiParam('skinType', name)}
                />
                {name}
              </span>
              <span className="facet-count">{count}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="facet">
        <legend>Concern</legend>
        <div className="facet-list">
          {Object.entries(facets?.concerns || {}).map(([name, count]) => (
            <label key={name} className="facet-check">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={isMultiChecked('concern', name)}
                  onChange={() => toggleMultiParam('concern', name)}
                />
                {name}
              </span>
              <span className="facet-count">{count}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="facet" style={{ borderBottom: 0 }}>
        <legend>Price</legend>
        <div className="facet-list">
          {PRICE_BUCKETS.map((b) => (
            <label key={b.key} className="facet-check">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={isMultiChecked('priceBucket', b.key)}
                  onChange={() => toggleMultiParam('priceBucket', b.key)}
                />
                {b.label}
              </span>
              <span className="facet-count">{facets?.priceBuckets?.[b.key] || 0}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );

  return (
    <div className="wrap">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{pageTitle}</span>
      </nav>

      <div className="page-head">
        <div className="eyebrow">Skinora Catalog</div>
        <h1>{pageTitle}</h1>
        <p style={{ margin: '0 0 6px', color: 'var(--muted)', maxWidth: 620 }}>
          Thoughtfully curated skincare essentials — gentle cleansers, targeted serums, barrier
          creams, and breathable sunscreens.
        </p>

        <div className="sub-nav">
          {SUB_NAV_PILLS.map((pill) => {
            const isAll = Object.keys(pill.params).length === 0 && activeChips.length === 0;
            const isMatch =
              Object.keys(pill.params).length > 0 &&
              Object.entries(pill.params).every(([k, v]) => queryObj[k] === v);
            return (
              <button
                key={pill.label}
                type="button"
                className={`pill-btn ${isAll || isMatch ? 'is-active' : ''}`}
                onClick={() => setSearchParams(pill.params)}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="shop-layout">
        <aside className="shop-sidebar-desktop" aria-label="Filter skincare products">
          {renderFacets()}
        </aside>

        <div>
          <div className="shop-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm mobile-only"
                onClick={() => setMobileFilterOpen(true)}
              >
                <SlidersHorizontal size={14} /> Filter
              </button>
              <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                {loading ? 'Updating...' : `${products.length} ${products.length === 1 ? 'product' : 'products'}`}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label htmlFor="shop-sort" style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                Sort by
              </label>
              <select
                id="shop-sort"
                className="sort-select"
                value={queryObj.sort || 'featured'}
                onChange={(e) => {
                  const next = new URLSearchParams(searchParams);
                  next.set('sort', e.target.value);
                  setSearchParams(next);
                }}
              >
                <option value="featured">Featured</option>
                <option value="best_selling">Best selling</option>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="name_asc">Name: A–Z</option>
              </select>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="active-chips">
              {activeChips.map((chip) => (
                <button
                  key={`${chip.key}-${chip.val}`}
                  type="button"
                  className="chip"
                  onClick={() => removeChip(chip)}
                >
                  {chip.label} <X size={13} />
                </button>
              ))}
              <button
                type="button"
                className="text-link"
                style={{ fontSize: 11, marginLeft: 6 }}
                onClick={clearAllFilters}
              >
                Clear all
              </button>
            </div>
          )}

          {loading ? (
            <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--muted)' }}>
              Loading Skinora collection...
            </div>
          ) : products.length === 0 ? (
            <div
              style={{
                padding: '56px 20px',
                textAlign: 'center',
                background: 'var(--cream)',
                border: '1px solid var(--line)'
              }}
            >
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 8px' }}>
                No matching skincare products
              </h3>
              <p style={{ color: 'var(--muted)', margin: '0 0 18px' }}>
                Try clearing one or more filters to view our full catalog.
              </p>
              <button type="button" className="btn btn-wine" onClick={clearAllFilters}>
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid-3">
              {products.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-In Filter Drawer */}
      {mobileFilterOpen && (
        <div className="backdrop is-left" onClick={() => setMobileFilterOpen(false)}>
          <div className="drawer" style={{ maxWidth: 340 }} onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>Filters</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close filters"
                onClick={() => setMobileFilterOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="drawer-body">{renderFacets()}</div>
            <div className="drawer-foot" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={clearAllFilters}>
                Clear all
              </button>
              <button
                type="button"
                className="btn btn-wine btn-sm"
                onClick={() => setMobileFilterOpen(false)}
              >
                Show results ({products.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
