import express from 'express';
import mongoose from 'mongoose';
import Order from '../database/models/Order.js';
import User from '../database/models/User.js';
import { cancelOrder } from '../services/orderStockService.js';
import {
  clientUrl,
  findPaymentsByTranId,
  gatewayName,
  getPaymentConfig,
  isRiskyPayment,
  isSuccessfulStatus,
  orderNumberFromTranId,
  paymentMode,
  paymentProblem,
  validatePayment
} from '../services/sslcommerzService.js';

/**
 * Online payment (SSLCOMMERZ).
 *   Public:  GET  /api/payments/config                 → is online payment switched on? (simulation / sandbox / live)
 *            POST /api/payments/sslcommerz/success     ┐ SSLCOMMERZ sends the customer's browser here after paying.
 *            POST /api/payments/sslcommerz/fail        │ Nothing sent here is trusted: every result is checked with
 *            POST /api/payments/sslcommerz/cancel      ┘ SSLCOMMERZ's own API before an order changes.
 *   Admin:   POST /api/admin/payments/:orderId/check   → ask SSLCOMMERZ again (e.g. the customer closed the browser)
 */

/* ---------------- shared helpers ---------------- */

async function findOrderByTranId(tranId) {
  const orderNumber = orderNumberFromTranId(tranId);
  if (!orderNumber) return null;
  return Order.findOne({ orderNumber, 'payment.tranId': String(tranId) });
}

/** Marks the order Paid (only once). Empties the customer's saved bag. Returns the updated order. */
async function markPaid(order, data) {
  const set = {
    paymentStatus: 'Paid',
    'payment.valId': String(data.val_id || ''),
    'payment.bankTranId': String(data.bank_tran_id || ''),
    'payment.cardType': String(data.card_type || ''),
    'payment.paidAt': new Date(),
    'payment.failedReason': ''
  };
  const notes = [];
  if (order.status === 'Cancelled') notes.push('Paid after the order was cancelled — reopen the order or refund the customer.');
  if (isRiskyPayment(data)) notes.push(`${gatewayName()} marked this payment as risky — contact the customer before shipping.`);
  if (notes.length) set['payment.note'] = notes.join(' ');
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: 'Paid' } },
    { $set: set },
    { new: true }
  );
  if (updated && updated.customer) {
    await User.updateOne({ _id: updated.customer }, { $set: { cart: [] } }).catch(() => {});
  }
  return updated || Order.findById(order._id);
}

/**
 * Payment failed or was cancelled: the order is cancelled and its items go back in stock.
 * Only a payment that is still "Pending" changes, so this can never undo a paid order.
 */
async function markUnsuccessful(order, paymentStatus, reason) {
  const set = { paymentStatus, 'payment.failedReason': reason };
  const cancelled = await cancelOrder(order._id, { filter: { paymentStatus: 'Pending' }, set });
  if (cancelled) return cancelled;
  // Already cancelled earlier (e.g. by the admin, stock already returned): only record the payment result.
  await Order.updateOne({ _id: order._id, paymentStatus: 'Pending' }, { $set: set });
  return Order.findById(order._id);
}

/**
 * An order must be checked by the gateway it was started with: a simulated payment can never confirm a sandbox or
 * live order, and the other way round. Throws when the shop has been switched to another gateway since.
 */
function requireSameGateway(order) {
  const startedWith = order.payment?.mode || 'sandbox';
  if (startedWith !== paymentMode()) {
    throw new Error(`this payment was started in ${startedWith} mode, but the shop is now in ${paymentMode()} mode.`);
  }
}

/** Looks for a successful payment at SSLCOMMERZ for this order and marks it Paid if it is genuine. */
async function confirmFromGateway(order) {
  requireSameGateway(order);
  const attempts = await findPaymentsByTranId(order.payment.tranId);
  for (const a of attempts.filter((x) => isSuccessfulStatus(x.status) && x.val_id)) {
    const data = await validatePayment(a.val_id);
    if (!paymentProblem(data, order)) return { paid: await markPaid(order, data), attempts };
  }
  return { paid: null, attempts };
}

const resultUrl = (orderNumber, result) =>
  `${clientUrl()}/payment/result?${new URLSearchParams({ order: orderNumber || '', result })}`;

/* ---------------- Public ---------------- */
export const publicPaymentRouter = express.Router();

publicPaymentRouter.get('/config', (_req, res) => {
  res.json(getPaymentConfig());
});

// SSLCOMMERZ returns the customer with an HTML form POST (not JSON).
const formBody = express.urlencoded({ extended: false, limit: '100kb' });
const field = (req, name) => {
  const v = (req.body && req.body[name]) ?? req.query[name];
  return typeof v === 'string' ? v.trim() : '';
};

publicPaymentRouter.all('/sslcommerz/success', formBody, async (req, res) => {
  const tranId = field(req, 'tran_id');
  try {
    const order = await findOrderByTranId(tranId);
    if (!order) return res.redirect(303, resultUrl('', 'unknown'));
    if (order.paymentStatus === 'Paid') return res.redirect(303, resultUrl(order.orderNumber, 'paid'));

    const valId = field(req, 'val_id');
    if (valId) {
      requireSameGateway(order);
      const data = await validatePayment(valId);
      const problem = paymentProblem(data, order);
      if (!problem) {
        await markPaid(order, data);
        return res.redirect(303, resultUrl(order.orderNumber, 'paid'));
      }
      // Not confirmed: keep the order Pending so the admin can check it. Never trust the browser's word.
      await Order.updateOne(
        { _id: order._id, paymentStatus: 'Pending' },
        { $set: { 'payment.failedReason': `Not confirmed: ${problem}` } }
      );
    }
    return res.redirect(303, resultUrl(order.orderNumber, 'pending'));
  } catch (err) {
    console.error('[Payment] success check failed:', err.message);
    return res.redirect(303, resultUrl(orderNumberFromTranId(tranId), 'pending'));
  }
});

function unsuccessfulHandler(kind) {
  return async (req, res) => {
    const tranId = field(req, 'tran_id');
    try {
      const order = await findOrderByTranId(tranId);
      if (!order) return res.redirect(303, resultUrl('', 'unknown'));
      if (order.paymentStatus !== 'Pending') {
        return res.redirect(303, resultUrl(order.orderNumber, order.paymentStatus === 'Paid' ? 'paid' : kind));
      }
      // Make sure SSLCOMMERZ really has no successful payment before cancelling anything.
      const { paid } = await confirmFromGateway(order);
      if (paid) return res.redirect(303, resultUrl(order.orderNumber, 'paid'));

      const reason =
        kind === 'cancelled'
          ? 'The customer cancelled the payment.'
          : `Payment failed${field(req, 'error') ? `: ${field(req, 'error').slice(0, 200)}` : '.'}`;
      await markUnsuccessful(order, kind === 'cancelled' ? 'Cancelled' : 'Failed', reason);
      return res.redirect(303, resultUrl(order.orderNumber, kind));
    } catch (err) {
      // SSLCOMMERZ could not be asked: leave the order Pending (the admin can check it later).
      console.error(`[Payment] ${kind} check failed:`, err.message);
      return res.redirect(303, resultUrl(orderNumberFromTranId(tranId), 'pending'));
    }
  };
}

publicPaymentRouter.all('/sslcommerz/fail', formBody, unsuccessfulHandler('failed'));
publicPaymentRouter.all('/sslcommerz/cancel', formBody, unsuccessfulHandler('cancelled'));

/* ---------------- Admin (mounted behind requireAdmin): /api/admin/payments ---------------- */
export const adminPaymentRouter = express.Router();

adminPaymentRouter.post('/:orderId/check', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) return res.status(404).json({ message: 'Order not found' });
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!order.payment?.tranId) return res.status(400).json({ message: 'This order was not paid online.' });
    if (order.paymentStatus === 'Paid') return res.json({ order, message: 'This order is already paid.' });
    if (!getPaymentConfig().enabled) return res.status(400).json({ message: 'Online payment is not set up (store ID / password missing).' });

    let result;
    try {
      result = await confirmFromGateway(order);
    } catch (err) {
      return res.status(502).json({ message: `The payment could not be checked: ${err.message}` });
    }
    if (result.paid) {
      return res.json({ order: result.paid, message: `${gatewayName()} confirmed the payment. The order is now Paid.` });
    }
    const seen = [...new Set(result.attempts.map((a) => a.status).filter(Boolean))].join(', ');
    return res.json({
      order,
      message: `${gatewayName()} has no successful payment for this order${seen ? ` (attempts: ${seen})` : ' (no payment attempt found)'}. Nothing was changed.`
    });
  } catch (err) {
    next(err);
  }
});
