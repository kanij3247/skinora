import express from 'express';
import rateLimit from 'express-rate-limit';
import Product from '../database/models/Product.js';
import Order from '../database/models/Order.js';
import ContactMessage from '../database/models/ContactMessage.js';
import { requireAdmin } from '../middleware/adminAuthentication.js';
import { handleImageUpload } from '../middleware/imageUpload.js';
import { adminBannerRouter } from './homepageBannerRoutes.js';
import { adminHeroBannerRouter } from './heroBannerRoutes.js';
import { adminPaymentRouter } from './paymentRoutes.js';
import { cancelOrder, reopenOrder } from '../services/orderStockService.js';
import { checkVariants, createProduct, updateProduct } from '../services/productSaveService.js';
import { checkDiscountPercent } from '../services/productPricing.js';
import { countsAsSale, isReportLanguage, isReportPeriod, makeSalesReport } from '../services/salesReportService.js';

/** A size with this many pieces left (or fewer) is shown as "low stock" in the admin dashboard. */
const LOW_STOCK_AT = 3;

/** Every size that is nearly or completely sold out (hidden products are left out), emptiest first. */
const findLowStock = (products) =>
  products
    .filter((p) => p.isActive)
    .flatMap((p) =>
      (p.variants || [])
        .filter((v) => v.stock <= LOW_STOCK_AT)
        .map((v) => ({ productId: p._id, name: p.name, variantLabel: v.label, stock: v.stock }))
    )
    .sort((a, b) => a.stock - b.stock);

const router = express.Router();
router.use(requireAdmin);

// Homepage banner management (admin only): /api/admin/banners
router.use('/banners', adminBannerRouter);

// The ONE homepage hero banner (admin only): /api/admin/hero-banner
router.use('/hero-banner', adminHeroBannerRouter);

// Online payments (admin only): /api/admin/payments/:orderId/check
router.use('/payments', adminPaymentRouter);

router.get('/stats', async (_req, res, next) => {
  try {
    const [products, orders, messagesCount] = await Promise.all([
      Product.find().lean(),
      Order.find().sort({ createdAt: -1 }).lean(),
      ContactMessage.countDocuments({ status: 'New' })
    ]);

    // Revenue: orders that are not cancelled. Online orders only count once the payment is confirmed.
    const nonCancelledOrders = orders.filter(countsAsSale);
    const totalRevenue = nonCancelledOrders.reduce((s, o) => s + (o.total || 0), 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const deliveredOrders = orders.filter((o) => o.status === 'Delivered').length;

    const statusCounts = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    res.json({
      totalRevenue,
      totalOrders: orders.length,
      pendingOrders,
      deliveredOrders,
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.isActive).length,
      lowStock: findLowStock(products),
      unreadMessages: messagesCount,
      statusCounts,
      recentOrders: orders.slice(0, 6)
    });
  } catch (err) {
    next(err);
  }
});

// AI Report: POST /api/admin/ai-report { period: 'weekly' | 'monthly', language: 'en' | 'bn' }
// At most 10 reports in 5 minutes, so the free Gemini limit is not used up.
const reportLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'You have made many reports. Please wait a few minutes and try again.' }
});

router.post('/ai-report', reportLimiter, async (req, res, next) => {
  try {
    const { period, language = 'en' } = req.body || {};
    if (!isReportPeriod(period)) return res.status(400).json({ message: 'Please choose a weekly or a monthly report.' });
    if (!isReportLanguage(language)) return res.status(400).json({ message: 'Please choose English or Bangla.' });
    const lowStock = findLowStock(await Product.find({ isActive: true }).lean());
    res.json(await makeSalesReport({ period, language, lowStock }));
  } catch (err) {
    next(err);
  }
});

// Upload one image: POST /api/admin/upload?folder=products|banners  (form field "image")
router.post('/upload', handleImageUpload);

router.get('/products', async (_req, res, next) => {
  try {
    // Not .lean(): minPrice and totalStock are calculated by the Product model, and .lean() leaves them out.
    const products = await Product.find().sort({ sortOrder: 1, createdAt: -1 });
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (!data.slug && data.name) {
      data.slug = String(data.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
    const { variants, error } = checkVariants(data.variants);
    if (error) return res.status(400).json({ message: error });
    const discount = checkDiscountPercent(data.discountPercent);
    if (discount.error) return res.status(400).json({ message: discount.error });
    data.discountPercent = discount.value;
    const created = await createProduct(data, variants);
    res.status(201).json({ product: created });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'A product with that slug already exists' });
    }
    next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    if (req.body.discountPercent !== undefined) {
      const discount = checkDiscountPercent(req.body.discountPercent);
      if (discount.error) return res.status(400).json({ message: discount.error });
      req.body.discountPercent = discount.value;
    }
    if (req.body.variants !== undefined) {
      const { variants, error } = checkVariants(req.body.variants);
      if (error) return res.status(400).json({ message: error });
      const result = await updateProduct(req.params.id, req.body, variants);
      if (result.notFound) return res.status(404).json({ message: 'Product not found' });
      if (result.conflict) return res.status(409).json({ message: result.conflict });
      return res.json({ product: result.product });
    }
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
});

// Delete a category: DELETE /api/admin/categories/Lip%20Care?moveTo=Serum
// Every product needs a category, so its products move to another one; the shop's filter then no longer shows it.
router.delete('/categories/:name', async (req, res, next) => {
  try {
    const { name } = req.params;
    const moveTo = String(req.query.moveTo || '').trim();
    if (!moveTo || moveTo === name) {
      return res.status(400).json({ message: 'Please choose another category for its products.' });
    }
    const result = await Product.updateMany({ category: name }, { category: moveTo }, { runValidators: true });
    if (result.matchedCount === 0) return res.status(404).json({ message: `No product has the category "${name}".` });
    res.json({ moved: result.matchedCount });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    // customer: the account that placed the order (name, email, phone only — never the password hash).
    // Orders from before customer accounts simply have no customer.
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate('customer', 'name email phone')
      .lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Cancelling puts the items back on the shelf, reopening takes them off again (see orderStockService.js).
    if (status === 'Cancelled') {
      // An online order whose payment never finished: cancelling also closes the payment.
      const cancelled =
        (await cancelOrder(order._id, {
          filter: { paymentStatus: 'Pending' },
          set: {
            paymentStatus: 'Cancelled',
            'payment.failedReason': 'Order cancelled by the admin before the payment was confirmed.'
          }
        })) || (await cancelOrder(order._id));
      return res.json({ order: cancelled || (await Order.findById(order._id)) }); // already cancelled: nothing to do
    }

    if (order.status === 'Cancelled') {
      const { order: reopened, soldOut } = await reopenOrder(order, status);
      if (soldOut) {
        return res.status(400).json({
          message: `Cannot reopen this order: not enough stock for ${soldOut.name} (${soldOut.variantLabel})`
        });
      }
      if (reopened) return res.json({ order: reopened });
    } else {
      const updated = await Order.findOneAndUpdate(
        { _id: order._id, status: { $ne: 'Cancelled' } },
        { $set: { status } },
        { new: true }
      );
      if (updated) return res.json({ order: updated });
    }
    res.status(409).json({ message: 'This order was just changed by someone else. Please refresh and try again.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/orders/:id', async (req, res, next) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json({ message: 'Order deleted' });
  } catch (err) {
    next(err);
  }
});

router.get('/messages', async (_req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id', async (req, res, next) => {
  try {
    const status = req.body.status === 'Resolved' ? 'Resolved' : 'New';
    const message = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    res.json({ message });
  } catch (err) {
    next(err);
  }
});

// ---- Deleting customer messages (admin only) ----
// "Delete all" requires an explicit confirmation code so it can never run by accident.
const DELETE_ALL_MESSAGES = 'DELETE_ALL_MESSAGES';

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Message not found' });
    }
    res.json({ message: 'Message deleted', deletedCount: 1 });
  } catch (err) {
    next(err);
  }
});

router.delete('/messages', async (req, res, next) => {
  try {
    if (req.query.confirm !== DELETE_ALL_MESSAGES) {
      return res
        .status(400)
        .json({ message: `To delete all messages, add ?confirm=${DELETE_ALL_MESSAGES}` });
    }
    const result = await ContactMessage.deleteMany({});
    res.json({ message: 'All messages deleted', deletedCount: result.deletedCount });
  } catch (err) {
    next(err);
  }
});

export default router;
