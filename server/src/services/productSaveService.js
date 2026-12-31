import Product from '../database/models/Product.js';

/**
 * Checking and saving a product's sizes (label, price, stock) from the Admin Dashboard.
 */
const MAX_STOCK = 1000000;
const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';
const asNumber = (v) => (typeof v === 'number' || typeof v === 'string' ? Number(v) : NaN);

/**
 * Returns { variants } ready to save, or { error } with a message for the admin.
 * Nothing is guessed: an empty or invalid price / stock is refused, never saved as 0.
 */
export function checkVariants(input) {
  if (!Array.isArray(input) || input.length === 0) return { error: 'Add at least one size with a price and stock.' };
  const errors = [];
  const labels = new Set();
  const variants = input.map((v, i) => {
    const label = String(v?.label ?? '').trim();
    const name = label || `Size ${i + 1}`;
    if (!label) errors.push(`Size ${i + 1}: please enter the size, e.g. 50ml.`);
    // Orders find a size by its label, so two sizes with the same label would mix up their stock
    else if (labels.has(label.toLowerCase())) errors.push(`${name}: this size is listed twice.`);
    labels.add(label.toLowerCase());

    const price = asNumber(v?.price);
    if (isBlank(v?.price)) errors.push(`${name}: please enter a price.`);
    else if (!Number.isFinite(price) || price < 0) errors.push(`${name}: the price must be 0 or more.`);

    const stock = asNumber(v?.stock);
    if (isBlank(v?.stock)) errors.push(`${name}: please enter the stock (0 if there is none).`);
    else if (!Number.isInteger(stock) || stock < 0 || stock > MAX_STOCK) {
      errors.push(`${name}: the stock must be a whole number, 0 or more.`);
    }
    return { ...v, label, price, stock };
  });
  return errors.length ? { error: errors.join(' ') } : { variants };
}

/** "stockBefore" is only a hint from the edit form (see updateProduct); it is never stored. */
const withoutHint = ({ stockBefore, ...v }) => v;

export function createProduct(data, variants) {
  return Product.create({ ...data, variants: variants.map(withoutHint) });
}

/**
 * Updates a product that has sizes in the request.
 *
 * Customers can order while the edit form is open, so the form also sends "stockBefore" (the stock it was
 * opened with). If the admin did not touch the stock, the current stock is kept. If both changed, nothing is
 * saved and the admin is told. The save itself only happens if no order changed the stock in between.
 *
 * Returns { product }, { notFound: true } or { conflict: message }.
 */
export async function updateProduct(id, data, variants) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const current = await Product.findById(id, { variants: 1 }).lean();
    if (!current) return { notFound: true };
    const saved = current.variants || [];

    const next = [];
    for (const v of variants) {
      const now = v._id ? saved.find((x) => String(x._id) === String(v._id)) : null;
      let { stock } = v;
      if (now && !isBlank(v.stockBefore) && Number(v.stockBefore) !== now.stock) {
        if (stock !== Number(v.stockBefore)) {
          return {
            conflict:
              `The stock of ${v.label} changed from ${v.stockBefore} to ${now.stock} while you were editing ` +
              '(for example, a customer placed an order). Nothing was saved. Please open the product again and enter the new stock.'
          };
        }
        stock = now.stock;
      }
      next.push({ ...withoutHint(v), stock });
    }

    const filter = { _id: id };
    if (saved.length) {
      filter.$and = saved.map((x) => ({
        variants: { $elemMatch: { ...(x._id ? { _id: x._id } : { label: x.label }), stock: x.stock } }
      }));
    }
    const product = await Product.findOneAndUpdate(filter, { ...data, variants: next }, { new: true, runValidators: true });
    if (product) return { product };
    // An order changed the stock at this exact moment: read it again and retry.
  }
  return { conflict: 'This product is being ordered right now. Nothing was saved. Please try again.' };
}
