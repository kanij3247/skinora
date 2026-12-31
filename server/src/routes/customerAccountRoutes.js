/**
 * Customer accounts: /api/customer/...
 *   POST /register, POST /login                     (public, rate limited)
 *   GET/PUT /me, PUT /me/password                    (logged-in customer only)
 *   GET/PUT /cart, POST /cart/merge                  (logged-in customer only — saved shopping bag)
 *   GET /orders, GET /orders/:orderNumber            (logged-in customer only — their OWN orders)
 *   POST /orders/:orderNumber/cancel                 (logged-in customer only — until the order is packed)
 * Completely separate from the admin login (/api/auth/login) and admin routes (/api/admin/...).
 */
import express from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import User from '../database/models/User.js';
import Order from '../database/models/Order.js';
import { requireCustomer, signCustomerToken } from '../middleware/customerAuthentication.js';
import { normalizeCart, toRawItem } from '../services/customerCartService.js';
import { CUSTOMER_CAN_CANCEL, cancelOrder } from '../services/orderStockService.js';
import {
  isValidEmail,
  nameProblem,
  normalizeBdPhone,
  normalizeEmail,
  normalizeName,
  passwordProblem
} from '../config/customerValidation.js';

const router = express.Router();
const BCRYPT_ROUNDS = 10;
const INVALID_LOGIN = 'Incorrect email/mobile number or password.';
// Compared when no account matches, so a wrong email takes about as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('skinora-no-such-account', BCRYPT_ROUNDS);

/* ---------- Rate limits (per IP address) ---------- */
const limitMessage = (what) => ({ message: `Too many ${what}. Please wait a few minutes and try again.` });
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // 10 FAILED attempts per 15 minutes (successful logins are not counted)
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitMessage('login attempts')
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10, // 10 registrations per hour
  standardHeaders: true,
  legacyHeaders: false,
  message: limitMessage('sign-up attempts')
});
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitMessage('password attempts')
});

/** The only customer details ever sent to the browser (never the password hash). */
const publicCustomer = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  phone: u.phone || '',
  createdAt: u.createdAt
});

/* ---------- Register ---------- */
router.post('/register', registerLimiter, async (req, res, next) => {
  try {
    const name = normalizeName(req.body?.name);
    const email = normalizeEmail(req.body?.email);
    const phone = normalizeBdPhone(req.body?.phone);
    const { password, confirmPassword } = req.body || {};

    const errors = {};
    const nameErr = nameProblem(name);
    if (nameErr) errors.name = nameErr;
    if (!email) errors.email = 'Email address is required.';
    else if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';
    if (!req.body?.phone) errors.phone = 'Mobile number is required.';
    else if (!phone) errors.phone = 'Please enter a valid Bangladesh mobile number (e.g. 01712345678).';
    const pwErr = passwordProblem(password);
    if (pwErr) errors.password = pwErr;
    if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: Object.values(errors)[0], errors });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({
        message: 'An account with this email already exists. Please log in instead.',
        errors: { email: 'This email is already registered.' }
      });
    }
    if (await User.exists({ phone })) {
      return res.status(409).json({
        message: 'An account with this mobile number already exists. Please log in instead.',
        errors: { phone: 'This mobile number is already registered.' }
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    let user;
    try {
      user = await User.create({ name, email, phone, passwordHash, role: 'customer', cart: [] });
    } catch (err) {
      if (err.code === 11000) {
        // two sign-ups with the same email/phone at the same moment
        return res.status(409).json({ message: 'An account with these details already exists. Please log in instead.' });
      }
      throw err;
    }

    res.status(201).json({ token: signCustomerToken(user), customer: publicCustomer(user) });
  } catch (err) {
    next(err);
  }
});

/* ---------- Login (email OR mobile number) ---------- */
router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Please enter your email or mobile number and your password.' });
    }

    let query = null;
    if (identifier.includes('@')) query = { email: normalizeEmail(identifier) };
    else {
      const phone = normalizeBdPhone(identifier);
      if (phone) query = { phone };
    }

    const user = query ? await User.findOne({ ...query, role: 'customer' }) : null;
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) return res.status(401).json({ message: INVALID_LOGIN });

    res.json({ token: signCustomerToken(user), customer: publicCustomer(user) });
  } catch (err) {
    next(err);
  }
});

/* ---------- Everything below: logged-in customer only ---------- */
router.use(requireCustomer);

router.get('/me', (req, res) => {
  res.json({ customer: publicCustomer(req.customer) });
});

router.put('/me', async (req, res, next) => {
  try {
    const name = normalizeName(req.body?.name);
    const phone = normalizeBdPhone(req.body?.phone);
    const errors = {};
    const nameErr = nameProblem(name);
    if (nameErr) errors.name = nameErr;
    if (!phone) errors.phone = 'Please enter a valid Bangladesh mobile number (e.g. 01712345678).';
    if (Object.keys(errors).length) return res.status(400).json({ message: Object.values(errors)[0], errors });

    if (phone !== req.customer.phone && (await User.exists({ phone, _id: { $ne: req.customer._id } }))) {
      return res.status(409).json({
        message: 'This mobile number is already used by another account.',
        errors: { phone: 'This mobile number is already registered.' }
      });
    }
    const user = await User.findByIdAndUpdate(
      req.customer._id,
      { $set: { name, phone } },
      { new: true, runValidators: true }
    );
    res.json({ customer: publicCustomer(user), message: 'Your profile has been updated.' });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'This mobile number is already used by another account.' });
    next(err);
  }
});

router.put('/me/password', passwordLimiter, async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    const user = await User.findById(req.customer._id);
    if (typeof currentPassword !== 'string' || !(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Your current password is not correct.', errors: { currentPassword: 'Not correct.' } });
    }
    const pwErr = passwordProblem(newPassword);
    if (pwErr) return res.status(400).json({ message: pwErr, errors: { newPassword: pwErr } });
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New passwords do not match.', errors: { confirmPassword: 'Passwords do not match.' } });
    }
    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await user.save();
    res.json({ message: 'Your password has been changed.' });
  } catch (err) {
    next(err);
  }
});

/* ---------- Saved shopping bag ---------- */
const cartReply = (res, r) =>
  res.json({ items: r.items, removed: r.removed, reduced: r.reduced });

router.get('/cart', async (req, res, next) => {
  try {
    const r = await normalizeCart(req.customer.cart || []);
    cartReply(res, r);
  } catch (err) {
    next(err);
  }
});

/** Replace the saved bag with the bag in the browser. */
router.put('/cart', async (req, res, next) => {
  try {
    if (!Array.isArray(req.body?.items)) return res.status(400).json({ message: 'items must be a list.' });
    const r = await normalizeCart(req.body.items);
    await User.updateOne({ _id: req.customer._id }, { $set: { cart: r.stored } });
    cartReply(res, r);
  } catch (err) {
    next(err);
  }
});

/** After login/registration: combine the visitor's bag with the bag saved in the account. */
router.post('/cart/merge', async (req, res, next) => {
  try {
    if (!Array.isArray(req.body?.items)) return res.status(400).json({ message: 'items must be a list.' });
    const saved = (req.customer.cart || []).map((c) => toRawItem(c.toObject ? c.toObject() : c));
    const r = await normalizeCart([...saved, ...req.body.items]);
    await User.updateOne({ _id: req.customer._id }, { $set: { cart: r.stored } });
    cartReply(res, r);
  } catch (err) {
    next(err);
  }
});

/* ---------- The customer's OWN orders ---------- */
const ORDER_FIELDS =
  'orderNumber customerName phone area address note items subtotal deliveryFee total paymentMethod paymentStatus payment.mode payment.cardType payment.paidAt payment.amount status cancelledBy createdAt updatedAt';

/** Can the customer still cancel this order? Paid orders need a refund, so the shop has to do those. */
const canCancel = (o) => CUSTOMER_CAN_CANCEL.includes(o.status) && o.paymentStatus !== 'Paid';

router.get('/orders', async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.customer._id }).select(ORDER_FIELDS).sort({ createdAt: -1 }).lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:orderNumber', async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    // Only finds the order if it belongs to THIS customer — other customers' orders look like "not found".
    const order = await Order.findOne({ orderNumber, customer: req.customer._id }).select(ORDER_FIELDS).lean();
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json({ order: { ...order, canCancel: canCancel(order) } });
  } catch (err) {
    next(err);
  }
});

/** The customer cancels their own order. The items go back in stock (once, see orderStockService.js). */
router.post('/orders/:orderNumber/cancel', async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const mine = { orderNumber, customer: req.customer._id };
    const order = await Order.findOne(mine).select('_id').lean();
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const from = CUSTOMER_CAN_CANCEL;
    const cancelled =
      // An online payment that was never finished is closed together with the order.
      (await cancelOrder(order._id, {
        from,
        filter: { paymentStatus: 'Pending' },
        set: {
          cancelledBy: 'customer',
          paymentStatus: 'Cancelled',
          'payment.failedReason': 'The customer cancelled the order before the payment was confirmed.'
        }
      })) ||
      (await cancelOrder(order._id, {
        from,
        filter: { paymentStatus: { $nin: ['Pending', 'Paid'] } },
        set: { cancelledBy: 'customer' }
      }));

    const now = await Order.findOne(mine).select(ORDER_FIELDS).lean();
    if (!cancelled) {
      let message = `This order is already ${now.status.toLowerCase()}, so it can no longer be cancelled here. Please contact us.`;
      if (now.status === 'Cancelled') message = 'This order is already cancelled.';
      else if (now.paymentStatus === 'Paid') message = 'This order is already paid online. Please contact us to cancel it and get a refund.';
      return res.status(409).json({ message });
    }
    res.json({ order: { ...now, canCancel: false }, message: 'Your order has been cancelled.' });
  } catch (err) {
    next(err);
  }
});

export default router;
