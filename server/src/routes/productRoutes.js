import express from 'express';
import Product from '../database/models/Product.js';
import { withSellingPrices } from '../services/productPricing.js';

const router = express.Router();

function splitParam(val) {
  if (!val) return [];
  return String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// Products are passed through withSellingPrices() first, so v.price is the price to pay (after any discount).
function getMinPrice(product) {
  if (!product.variants || product.variants.length === 0) return 0;
  return Math.min(...product.variants.map((v) => v.price));
}

// The order of the shop's filter lists. A name that is not here (a new one from the admin) comes after these.
const CATEGORY_ORDER = ['Cleanser', 'Toner', 'Serum', 'Moisturizer', 'Sunscreen', 'Eye Care', 'Exfoliant & Mask'];
const STEP_ORDER = ['Cleanse', 'Tone', 'Toner', 'Treat', 'Moisturize', 'Protect'];

/** Sorts { name: count } by one of the lists above; capital or small letters make no difference. */
function inOrder(counts, order) {
  const place = (name) => {
    const i = order.findIndex((o) => o.toLowerCase() === name.toLowerCase());
    return i === -1 ? order.length : i;
  };
  return Object.fromEntries(Object.entries(counts).sort((a, b) => place(a[0]) - place(b[0])));
}

function buildFacets(allProducts) {
  const categories = {};
  const brands = {};
  const skinTypes = {};
  const concerns = {};
  const routineSteps = {};
  const priceBuckets = {
    under_1000: 0,
    '1000_1499': 0,
    '1500_1999': 0,
    '2000_plus': 0
  };

  for (const p of allProducts) {
    categories[p.category] = (categories[p.category] || 0) + 1;
    brands[p.brand] = (brands[p.brand] || 0) + 1;
    routineSteps[p.routineStep] = (routineSteps[p.routineStep] || 0) + 1;
    for (const st of p.skinTypes || []) {
      skinTypes[st] = (skinTypes[st] || 0) + 1;
    }
    for (const c of p.concerns || []) {
      concerns[c] = (concerns[c] || 0) + 1;
    }
    const min = getMinPrice(p);
    if (min < 1000) priceBuckets.under_1000 += 1;
    else if (min < 1500) priceBuckets['1000_1499'] += 1;
    else if (min < 2000) priceBuckets['1500_1999'] += 1;
    else priceBuckets['2000_plus'] += 1;
  }

  return {
    totalActive: allProducts.length,
    categories: inOrder(categories, CATEGORY_ORDER),
    brands,
    skinTypes,
    concerns,
    routineSteps: inOrder(routineSteps, STEP_ORDER),
    priceBuckets
  };
}

router.get('/', async (req, res, next) => {
  try {
    const {
      category,
      routineStep,
      brand,
      skinType,
      concern,
      bestSeller,
      newArrival,
      featured,
      featuredGroup,
      priceBucket,
      minPrice,
      maxPrice,
      q,
      sort = 'featured'
    } = req.query;

    const allActive = (await Product.find({ isActive: true }).lean({ virtuals: true })).map(withSellingPrices);
    const facets = buildFacets(allActive);

    const cats = splitParam(category);
    const steps = splitParam(routineStep);
    const brs = splitParam(brand);
    const sts = splitParam(skinType);
    const cons = splitParam(concern);
    const priceKeys = splitParam(priceBucket);
    const searchQ = q ? String(q).trim().toLowerCase() : '';

    let filtered = allActive.filter((p) => {
      if (cats.length && !cats.includes(p.category)) return false;
      if (steps.length && !steps.includes(p.routineStep)) return false;
      if (brs.length && !brs.includes(p.brand)) return false;
      if (sts.length && !sts.some((st) => (p.skinTypes || []).includes(st))) return false;
      if (cons.length && !cons.some((c) => (p.concerns || []).includes(c))) return false;
      if (bestSeller === 'true' && !p.isBestSeller) return false;
      if (newArrival === 'true' && !p.isNewArrival) return false;
      if (featured === 'true' && !p.isFeatured) return false;
      if (featuredGroup && p.featuredGroup !== featuredGroup) return false;

      const pMin = getMinPrice(p);
      if (minPrice !== undefined && pMin < Number(minPrice)) return false;
      if (maxPrice !== undefined && pMin > Number(maxPrice)) return false;

      if (priceKeys.length) {
        const matchesBucket = priceKeys.some((k) => {
          if (k === 'under_1000') return pMin < 1000;
          if (k === '1000_1499') return pMin >= 1000 && pMin <= 1499;
          if (k === '1500_1999') return pMin >= 1500 && pMin <= 1999;
          if (k === '2000_plus') return pMin >= 2000;
          return true;
        });
        if (!matchesBucket) return false;
      }

      if (searchQ) {
        const haystack = [
          p.name,
          p.brand,
          p.category,
          p.routineStep,
          p.shortSummary,
          p.description,
          p.keyActives,
          ...(p.concerns || []),
          ...(p.skinTypes || [])
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(searchQ)) return false;
      }

      return true;
    });

    filtered = filtered.map((p) => ({
      ...p,
      minPrice: getMinPrice(p),
      totalStock: (p.variants || []).reduce((s, v) => s + (v.stock || 0), 0)
    }));

    filtered.sort((a, b) => {
      if (sort === 'price_asc') return a.minPrice - b.minPrice;
      if (sort === 'price_desc') return b.minPrice - a.minPrice;
      if (sort === 'name_asc') return a.name.localeCompare(b.name);
      if (sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === 'best_selling') {
        if (a.isBestSeller !== b.isBestSeller) return a.isBestSeller ? -1 : 1;
        return (a.sortOrder || 100) - (b.sortOrder || 100);
      }
      // featured default
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return (a.sortOrder || 100) - (b.sortOrder || 100);
    });

    res.json({
      products: filtered,
      total: filtered.length,
      facets
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const found = await Product.findOne({ slug: req.params.slug, isActive: true }).lean({
      virtuals: true
    });
    if (!found) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = withSellingPrices(found);

    const relatedDocs = await Product.find({
      isActive: true,
      _id: { $ne: product._id },
      $or: [{ category: product.category }, { concerns: { $in: product.concerns || [] } }]
    })
      .sort({ isBestSeller: -1, sortOrder: 1 })
      .limit(4)
      .lean({ virtuals: true });

    const related = relatedDocs.map(withSellingPrices);

    res.json({ product, related });
  } catch (err) {
    next(err);
  }
});

export default router;
