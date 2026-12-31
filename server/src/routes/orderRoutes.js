import express from 'express';
import mongoose from 'mongoose';
import Order from '../database/models/Order.js';
import Product from '../database/models/Product.js';
import User from '../database/models/User.js';
import { requireCustomer } from '../middleware/customerAuthentication.js';
import { cancelOrder, putBackStock, takeStock } from '../services/orderStockService.js';
import { sellingPrice } from '../services/productPricing.js';
import { getPaymentConfig, initPayment, newTranId, paymentMode } from '../services/sslcommerzService.js';

const router = express.Router();

export const DELIVERY_FEES = {
  inside_dhaka: 70,
  outside_dhaka: 120
};

async function generateOrderNumber() {
  const count = await Order.countDocuments();
  const base = 10001 + count;
  const suffix = Math.floor(10 + Math.random() * 89);
  return `SKN-${base}${suffix}`;
}

// Placing an order requires a logged-in CUSTOMER account (checked on the server, not only in the browser).
router.post('/', requireCustomer, async (req, res, next) => {
  try {
    const { customerName, phone, area, address, note, items } = req.body;
    // 'cod' (Cash on Delivery, the default) or 'online' (SSLCOMMERZ)
    const payOnline = req.body.paymentMethod === 'online';

    if (!customerName || !String(customerName).trim()) {
      return res.status(400).json({ message: 'Full name is required' });
    }
    if (!phone || String(phone).replace(/\D/g, '').length < 10) {
      return res.status(400).json({ message: 'Valid mobile number is required' });
    }
    if (!['inside_dhaka', 'outside_dhaka'].includes(area)) {
      return res.status(400).json({ message: 'Please choose a valid delivery area' });
    }
    if (!address || !String(address).trim()) {
      return res.status(400).json({ message: 'Delivery address is required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your bag is empty' });
    }

    if (items.length > 50) {
      return res.status(400).json({ message: 'Too many items in one order' });
    }
    if (payOnline && !getPaymentConfig().enabled) {
      return res.status(400).json({ message: 'Online payment is not available right now. Please choose Cash on Delivery.' });
    }

    const verifiedItems = [];
    // Stock needed per product size for the WHOLE order
    const needs = new Map();
    const addNeed = (product, variant, qty) => {
      const key = `${product._id}|${variant.label}`;
      const n = needs.get(key) || { product: product._id, name: product.name, variantId: variant._id, variantLabel: variant.label, quantity: 0 };
      n.quantity += qty;
      needs.set(key, n);
    };

    for (const item of items) {
      const qty = Math.min(99, Math.max(1, parseInt(item.quantity, 10) || 1));

      const product = mongoose.isValidObjectId(item.productId)
        ? await Product.findOne({ _id: item.productId, isActive: true })
        : null;
      if (!product) {
        return res.status(400).json({ message: `Product unavailable: ${item.name || 'Item'}` });
      }

      const variant = product.variants.find((v) => v.label === item.variantLabel);
      if (!variant) {
        return res
          .status(400)
          .json({ message: `Selected size unavailable for ${product.name}` });
      }

      addNeed(product, variant, qty);
      verifiedItems.push({
        product: product._id,
        name: product.name,
        slug: product.slug,
        image: product.images?.[0] || '/images/prod-cleanser-gel.jpg',
        variantId: variant._id,
        variantLabel: variant.label,
        price: sellingPrice(product, variant), // after any discount set in the Admin Dashboard
        quantity: qty
      });
    }

    // ---- Check stock for everything in the order ----
    for (const n of needs.values()) {
      const p = await Product.findById(n.product, { variants: 1 }).lean();
      const v = p?.variants.find((x) => x.label === n.variantLabel);
      if (!v || v.stock < n.quantity) {
        return res.status(400).json({
          message: `Only ${v ? v.stock : 0} left in stock for ${n.name} (${n.variantLabel})`
        });
      }
    }

    // ---- Take everything off the shelf, or nothing (safe even if two customers order at the same moment) ----
    const stockItems = [...needs.values()];
    const soldOut = await takeStock(stockItems);
    if (soldOut) {
      return res.status(400).json({
        message: `Sorry, ${soldOut.name} (${soldOut.variantLabel}) just sold out. Please update your bag.`
      });
    }

    const subtotal = verifiedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const deliveryFee = DELIVERY_FEES[area];
    const total = subtotal + deliveryFee;

    let order;
    try {
      const orderNumber = await generateOrderNumber();
      order = await Order.create({
        orderNumber,
        customer: req.customer._id,
        customerName: String(customerName).trim(),
        phone: String(phone).trim(),
        area,
        address: String(address).trim(),
        note: note ? String(note).trim() : '',
        items: verifiedItems,
        subtotal,
        deliveryFee,
        total,
        paymentMethod: payOnline ? 'Online Payment' : 'Cash on Delivery',
        paymentStatus: payOnline ? 'Pending' : 'Unpaid',
        payment: payOnline
          ? { provider: 'sslcommerz', mode: paymentMode(), tranId: newTranId(orderNumber), amount: total, currency: 'BDT' }
          : undefined,
        status: 'Pending'
      });
    } catch (err) {
      await putBackStock(stockItems);
      throw err;
    }

    if (payOnline) {
      // Online payment: the stock stays reserved and the bag stays saved until the payment is confirmed.
      const started = await initPayment(order, req.customer);
      if (!started.ok) {
        console.warn(`[Payment] could not start payment for ${order.orderNumber}: ${started.reason}`);
        await cancelOrder(order._id, {
          filter: { paymentStatus: 'Pending' },
          set: { paymentStatus: 'Failed', 'payment.failedReason': `Could not start the payment: ${started.reason}` }
        });
        return res.status(502).json({
          message: 'The online payment could not be started. Please try again in a moment, or choose Cash on Delivery.'
        });
      }
      return res.status(201).json({ order, payment: { redirectUrl: started.url } });
    }

    // Cash on Delivery: the bag has been ordered, so empty the bag saved in the customer's account.
    await User.updateOne({ _id: req.customer._id }, { $set: { cart: [] } }).catch(() => {});

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/track', async (req, res, next) => {
  try {
    const { orderNumber, phone } = req.query;
    if (!orderNumber || !phone) {
      return res.status(400).json({ message: 'Order number and phone number are required' });
    }

    const cleanOrderNo = String(orderNumber).trim().toUpperCase();
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-8);

    const order = await Order.findOne({ orderNumber: cleanOrderNo }).lean();
    if (!order) {
      return res.status(404).json({ message: 'No order found matching that order number' });
    }

    const orderPhoneDigits = String(order.phone).replace(/\D/g, '').slice(-8);
    if (orderPhoneDigits !== cleanPhone) {
      return res.status(404).json({ message: 'Phone number does not match this order' });
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
