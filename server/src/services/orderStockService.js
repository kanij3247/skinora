import Order from '../database/models/Order.js';
import Product from '../database/models/Product.js';

/**
 * Stock of orders — the ONE place that takes products off the shelf and puts them back.
 *
 * The rule: an order holds its stock exactly while its status is not "Cancelled".
 *   Order placed (Cash on Delivery or online) → stock is taken.
 *   Order cancelled / online payment failed   → the same quantities go back.
 *   Cancelled order reopened                  → stock is taken again.
 * Changing the status and "who returns the stock" is decided by ONE database update, so repeated or
 * simultaneous requests (double clicks, duplicate payment callbacks) can never move the stock twice.
 */

/** Everything an order takes from stock, added up per product size. */
export function orderStockItems(order) {
  const merged = new Map();
  const add = (product, name, variantId, variantLabel, quantity) => {
    if (!product) return;
    const key = `${product}|${variantLabel}`;
    const s = merged.get(key) || { product, name, variantId, variantLabel, quantity: 0 };
    s.quantity += quantity;
    merged.set(key, s);
  };
  for (const it of order.items || []) {
    add(it.product, it.name, it.variantId, it.variantLabel, it.quantity);
  }
  return [...merged.values()];
}

/** Changes one size's stock. Finds it by id (still right after the size is renamed), otherwise by label. */
async function changeStock(item, amount) {
  const enough = amount < 0 ? { stock: { $gte: -amount } } : {};
  const ways = [item.variantId && { _id: item.variantId }, { label: item.variantLabel }].filter(Boolean);
  for (const way of ways) {
    const r = await Product.updateOne(
      { _id: item.product, variants: { $elemMatch: { ...way, ...enough } } },
      { $inc: { 'variants.$.stock': amount } }
    );
    if (r.modifiedCount === 1) return true;
  }
  return false;
}

/** Puts items back on the shelf. */
export async function putBackStock(items) {
  for (const item of items) {
    if (!(await changeStock(item, item.quantity))) {
      console.warn(`[Stock] could not return ${item.quantity} × ${item.name} (${item.variantLabel}): the product or size no longer exists.`);
    }
  }
}

/**
 * Takes all items off the shelf, or none of them. Each step only succeeds if enough is left, so the stock
 * can never go below zero. Returns null when everything was taken, or the item that ran out.
 */
export async function takeStock(items) {
  const taken = [];
  try {
    for (const item of items) {
      if (!(await changeStock(item, -item.quantity))) {
        await putBackStock(taken);
        return item;
      }
      taken.push(item);
    }
    return null;
  } catch (err) {
    await putBackStock(taken).catch(() => {});
    throw err;
  }
}

/** A customer can cancel an order until it is packed. */
export const CUSTOMER_CAN_CANCEL = ['Pending', 'Confirmed'];

/**
 * Cancels an order and returns its stock — once. "filter" can add conditions, "set" extra fields to save,
 * "from" the only statuses it may be cancelled from.
 * Returns the cancelled order, or null if it was already cancelled (or did not match): then nothing changed.
 */
export async function cancelOrder(orderId, { filter = {}, set = {}, from } = {}) {
  const order = await Order.findOneAndUpdate(
    { ...filter, _id: orderId, status: from ? { $in: from } : { $ne: 'Cancelled' } },
    { $set: { ...set, status: 'Cancelled' } },
    { new: true }
  );
  if (order) await putBackStock(orderStockItems(order));
  return order;
}

/**
 * Reopens a cancelled order: takes its stock again, then changes the status.
 * Returns { order }, { soldOut: item } or { order: null } if it was no longer cancelled.
 */
export async function reopenOrder(order, status) {
  const items = orderStockItems(order);
  const soldOut = await takeStock(items);
  if (soldOut) return { soldOut };
  let reopened = null;
  try {
    reopened = await Order.findOneAndUpdate(
      { _id: order._id, status: 'Cancelled' },
      { $set: { status }, $unset: { cancelledBy: 1 } },
      { new: true }
    );
  } finally {
    if (!reopened) await putBackStock(items);
  }
  return { order: reopened };
}
