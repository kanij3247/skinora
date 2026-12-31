/**
 * The saved shopping bag of a customer account.
 *
 * The browser sends only WHAT is in the bag (product id + size + quantity). Names, pictures, prices and
 * stock limits are always looked up here in the database — a price sent by the browser is never used.
 */
import mongoose from 'mongoose';
import Product from '../database/models/Product.js';
import { sellingPrice } from './productPricing.js';

export const MAX_CART_LINES = 50;
const MAX_QTY = 99;

const clampQty = (q) => Math.min(MAX_QTY, Math.max(1, parseInt(q, 10) || 1));

/** Keeps only the fields we store, from a bag line sent by the browser or read from the database. */
export function toRawItem(item) {
  return {
    productId: String(item?.productId || ''),
    variantLabel: String(item?.variantLabel || ''),
    quantity: clampQty(item?.quantity)
  };
}

const keyOf = (raw) => `${raw.productId}::${raw.variantLabel}`;

/**
 * Checks bag lines against the database.
 * - Same product + size appearing twice → one line, quantities added.
 * - Quantities are limited to the stock that is available now.
 * - Lines for products that are hidden, deleted or out of stock are removed.
 * Returns { items (for the website), stored (for the database), removed, reduced }.
 */
export async function normalizeCart(rawLines) {
  const merged = new Map();
  for (const line of (Array.isArray(rawLines) ? rawLines : []).slice(0, MAX_CART_LINES * 2)) {
    const raw = toRawItem(line);
    if (!mongoose.isValidObjectId(raw.productId)) continue;
    const key = keyOf(raw);
    const prev = merged.get(key);
    if (prev) prev.quantity = clampQty(prev.quantity + raw.quantity);
    else merged.set(key, raw);
  }

  const productIds = [...merged.values()].map((r) => r.productId);
  const products = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const items = [];
  const stored = [];
  let removed = 0;
  let reduced = 0;

  for (const [key, raw] of merged) {
    if (items.length >= MAX_CART_LINES) {
      removed += 1;
      continue;
    }

    const product = byId.get(raw.productId);
    const variant = product?.variants?.find((v) => v.label === raw.variantLabel);
    const stock = variant?.stock || 0;
    if (!variant || stock <= 0) {
      removed += 1;
      continue;
    }
    const quantity = Math.min(raw.quantity, stock, MAX_QTY);
    if (quantity < raw.quantity) reduced += 1;
    items.push({
      key,
      productId: String(product._id),
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] || '/images/prod-cleanser-gel.jpg',
      variantLabel: variant.label,
      price: sellingPrice(product, variant),
      maxStock: Math.min(stock, MAX_QTY),
      quantity
    });
    stored.push({ ...raw, quantity });
  }

  return { items, stored, removed, reduced };
}
