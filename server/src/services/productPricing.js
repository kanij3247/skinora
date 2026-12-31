/**
 * Product discounts (set per product in Admin Dashboard → Products → Edit → "Discount (%)").
 *
 * - The price saved for each size is always the REGULAR price. A discount never changes it,
 *   so removing the discount (setting it to 0) brings the old price back exactly.
 * - The price a customer pays = regular price minus the discount, rounded to whole taka.
 * - Everything that charges money (orders, the customer's saved bag) uses sellingPrice(),
 *   so the browser can never choose its own price.
 */
export const MAX_DISCOUNT_PERCENT = 90;

/** The product's discount as a whole number from 0 to 90 (0 = no discount). */
export function discountPercentOf(product) {
  const pct = Number(product?.discountPercent);
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  return Math.min(MAX_DISCOUNT_PERCENT, Math.round(pct));
}

/** What a customer pays for one item of this size right now. */
export function sellingPrice(product, variant) {
  const regular = Number(variant?.price) || 0;
  const pct = discountPercentOf(product);
  return pct ? Math.round((regular * (100 - pct)) / 100) : regular;
}

/**
 * The product as the website shows it: each size's "price" is the price to pay and
 * "regularPrice" the price before the discount (the same number when there is no discount).
 * Only for the public shop; the Admin Dashboard keeps working with the regular prices.
 */
export function withSellingPrices(product) {
  const discountPercent = discountPercentOf(product);
  const variants = (product.variants || []).map((v) => ({
    ...v,
    regularPrice: v.price,
    price: sellingPrice(product, v)
  }));
  const lowest = (key) => (variants.length ? Math.min(...variants.map((v) => v[key])) : 0);
  return {
    ...product,
    discountPercent,
    variants,
    minPrice: lowest('price'),
    regularMinPrice: lowest('regularPrice'),
    totalStock: variants.reduce((s, v) => s + (v.stock || 0), 0)
  };
}

/**
 * Checks the discount typed in the Admin Dashboard.
 * Empty means no discount. Returns { value } or { error } with a message for the admin.
 */
export function checkDiscountPercent(input) {
  if (input === undefined || input === null || String(input).trim() === '') return { value: 0 };
  const n = Number(input);
  if (!Number.isInteger(n) || n < 0 || n > MAX_DISCOUNT_PERCENT) {
    return {
      error: `The discount must be a whole number from 0 to ${MAX_DISCOUNT_PERCENT} (0 = no discount).`
    };
  }
  return { value: n };
}
