import crypto from 'crypto';
import express from 'express';
import SimulatedPayment from '../database/models/SimulatedPayment.js';
import { gatewayUrl, isSimulation, simulatorCredentials } from '../services/sslcommerzService.js';
import {
  choosePage,
  messagePage,
  METHODS,
  otpPage,
  returnPage,
  TEST_OTP
} from '../services/paymentSimulatorPages.js';

/**
 * LOCAL PAYMENT SIMULATOR — for demonstrating the payment workflow while SSLCOMMERZ's sandbox is not available.
 * It is NOT SSLCOMMERZ: nothing here contacts SSLCOMMERZ and no money moves.
 *
 * It answers the same three API addresses with the same field names, so the normal payment code
 * (sslcommerzService.js, paymentRoutes.js) does its usual work and still checks every payment:
 *   POST /gwprocess/v4/api.php                             start a payment (needs store ID + store password)
 *   GET  /validator/api/validationserverAPI.php            is this payment real?
 *   GET  /validator/api/merchantTransIDvalidationAPI.php   find payments by transaction id
 * plus the payment pages the customer sees: /pay/:key
 *
 * Works only with SSLCOMMERZ_SIMULATOR=true, never in live or production mode, and only from this computer.
 */
const router = express.Router();
const SESSION_MINUTES = 30;
const MAX_OTP_TRIES = 3;
const LOCAL_ADDRESSES = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

router.use((req, res, next) => {
  if (!isSimulation() || !LOCAL_ADDRESSES.includes(req.socket.remoteAddress)) {
    return res.status(404).json({ message: 'Not found' });
  }
  res.setHeader('Cache-Control', 'no-store');
  next();
});
router.use(express.urlencoded({ extended: false, limit: '100kb' }));

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const randomId = (bytes) => `SIM${crypto.randomBytes(bytes).toString('hex').toUpperCase()}`;
const sha = (v) => crypto.createHash('sha256').update(text(v)).digest();

function storeAccepted({ store_id: id, store_passwd: password }) {
  const { storeId, storePassword } = simulatorCredentials();
  if (!storeId || !storePassword) return false;
  return crypto.timingSafeEqual(sha(id), sha(storeId)) && crypto.timingSafeEqual(sha(password), sha(storePassword));
}

router.get('/', (_req, res) => res.json({ simulator: true, message: 'Local payment simulation. Not SSLCOMMERZ.' }));

/* ---------------- the three APIs the shop's backend calls ---------------- */

const REQUIRED = [
  'total_amount', 'currency', 'tran_id', 'success_url', 'fail_url', 'cancel_url', 'cus_name', 'cus_email', 'cus_add1',
  'cus_city', 'cus_country', 'cus_phone', 'shipping_method', 'product_name', 'product_category', 'product_profile'
];

router.post('/gwprocess/v4/api.php', async (req, res, next) => {
  try {
    const f = req.body || {};
    const refuse = (failedreason) => res.json({ status: 'FAILED', failedreason, sessionkey: '', GatewayPageURL: '' });
    if (!storeAccepted(f)) return refuse('Store Credential Error Or Store is De-active');
    const missing = REQUIRED.find((k) => !text(f[k]));
    if (missing) return refuse(`Missing field: ${missing}`);
    const amount = Number(f.total_amount);
    if (!(amount >= 10 && amount <= 500000)) return refuse('The amount must be from 10.00 to 500000.00 BDT');
    if (f.currency !== 'BDT') return refuse('The simulator only supports BDT');

    const sessionKey = crypto.randomBytes(16).toString('hex');
    await SimulatedPayment.create({
      sessionKey,
      tranId: text(f.tran_id),
      amount: amount.toFixed(2),
      productName: text(f.product_name),
      successUrl: text(f.success_url),
      failUrl: text(f.fail_url),
      cancelUrl: text(f.cancel_url)
    });
    res.json({
      status: 'SUCCESS',
      failedreason: '',
      sessionkey: sessionKey,
      GatewayPageURL: `${gatewayUrl()}/pay/${sessionKey}`
    });
  } catch (err) {
    next(err);
  }
});

/** One payment in the form SSLCOMMERZ's APIs use. */
function apiFields(p, status = p.status) {
  return {
    status,
    tran_date: p.finishedAt?.toISOString().slice(0, 19).replace('T', ' ') || '',
    tran_id: p.tranId,
    val_id: p.valId,
    amount: p.amount,
    store_amount: p.amount,
    currency: 'BDT',
    currency_type: 'BDT',
    currency_amount: p.amount,
    bank_tran_id: p.bankTranId,
    card_type: METHODS[p.method]?.cardType || '',
    error: p.error,
    risk_level: '0',
    risk_title: 'Safe'
  };
}

router.get('/validator/api/validationserverAPI.php', async (req, res, next) => {
  try {
    if (!storeAccepted(req.query)) return res.json({ APIConnect: 'INVALID_REQUEST', status: 'INVALID_TRANSACTION' });
    const valId = text(req.query.val_id);
    if (!valId) return res.json({ APIConnect: 'DONE', status: 'INVALID_TRANSACTION' });
    // The first check answers VALID, every later one VALIDATED (like SSLCOMMERZ).
    const first = await SimulatedPayment.findOneAndUpdate(
      { valId, status: 'VALID', validatedAt: null },
      { $set: { validatedAt: new Date() } }
    );
    const payment = first || (await SimulatedPayment.findOne({ valId, status: 'VALID' }));
    if (!payment) return res.json({ APIConnect: 'DONE', status: 'INVALID_TRANSACTION' });
    res.json({ APIConnect: 'DONE', ...apiFields(payment, first ? 'VALID' : 'VALIDATED') });
  } catch (err) {
    next(err);
  }
});

router.get('/validator/api/merchantTransIDvalidationAPI.php', async (req, res, next) => {
  try {
    if (!storeAccepted(req.query)) return res.json({ APIConnect: 'INVALID_REQUEST' });
    const found = await SimulatedPayment.find({
      tranId: text(req.query.tran_id),
      status: { $ne: 'PENDING' }
    }).sort({ createdAt: 1 });
    const element = found.map((p) => apiFields(p, p.status === 'VALID' && p.validatedAt ? 'VALIDATED' : p.status));
    res.json({ APIConnect: 'DONE', no_of_trans_found: element.length, element });
  } catch (err) {
    next(err);
  }
});

/* ---------------- the payment pages the customer sees ---------------- */

const show = (res, { html, csp }, status = 200) =>
  res.status(status).set('Content-Security-Policy', csp).type('html').send(html);

/** The end of a payment. Opening the page again sends the same answer again (a duplicate callback). */
function showResult(res, p) {
  const url = { VALID: p.successUrl, FAILED: p.failUrl, CANCELLED: p.cancelUrl }[p.status];
  const fields = apiFields(p);
  if (p.status !== 'VALID') delete fields.val_id;
  return show(res, returnPage(p, url, fields));
}

/** Ends a payment once: two clicks at the same moment still give one result. */
async function finish(p, status, error = '') {
  const set = { status, error, finishedAt: new Date() };
  if (status === 'VALID') Object.assign(set, { valId: randomId(12), bankTranId: randomId(6) });
  const done = await SimulatedPayment.findOneAndUpdate({ _id: p._id, status: 'PENDING' }, { $set: set }, { new: true });
  return done || SimulatedPayment.findById(p._id);
}

/** Loads the payment of /pay/:key. Unknown, finished and expired payments are answered here. */
async function openPayment(req, res, next) {
  try {
    const p = await SimulatedPayment.findOne({ sessionKey: String(req.params.key) });
    if (!p) return show(res, messagePage('Payment not found', 'Please go back to the shop and start again.'), 404);
    if (p.status !== 'PENDING') return showResult(res, p);
    if (Date.now() - p.createdAt.getTime() > SESSION_MINUTES * 60000) {
      return showResult(res, await finish(p, 'FAILED', 'The payment page expired (simulated)'));
    }
    req.simulated = p;
    res.locals.base = `${req.baseUrl}/pay/${p.sessionKey}`;
    next();
  } catch (err) {
    next(err);
  }
}

router.get('/pay/:key', openPayment, (req, res) => show(res, choosePage(req.simulated, res.locals.base)));

// Opening a later step from the address bar simply starts at the first step.
router.get('/pay/:key/:step', openPayment, (_req, res) => res.redirect(303, res.locals.base));

router.post('/pay/:key/otp', openPayment, async (req, res, next) => {
  try {
    const method = text(req.body?.method);
    if (!Object.hasOwn(METHODS, method)) return res.redirect(303, res.locals.base);
    const p = await SimulatedPayment.findOneAndUpdate(
      { _id: req.simulated._id, status: 'PENDING' },
      { $set: { method } },
      { new: true }
    );
    if (!p) return res.redirect(303, res.locals.base);
    show(res, otpPage(p, res.locals.base));
  } catch (err) {
    next(err);
  }
});

router.post('/pay/:key/confirm', openPayment, async (req, res, next) => {
  try {
    const p = req.simulated;
    if (!p.method) return res.redirect(303, res.locals.base);
    if (text(req.body?.otp) !== TEST_OTP) {
      const now = await SimulatedPayment.findByIdAndUpdate(p._id, { $inc: { otpTries: 1 } }, { new: true });
      const left = MAX_OTP_TRIES - now.otpTries;
      if (left > 0) {
        return show(res, otpPage(now, res.locals.base, `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.`));
      }
      return showResult(res, await finish(p, 'FAILED', `Wrong OTP entered ${MAX_OTP_TRIES} times (simulated)`));
    }
    // The right code always completes the payment: the shop then marks the order Paid.
    showResult(res, await finish(p, 'VALID'));
  } catch (err) {
    next(err);
  }
});

router.post('/pay/:key/cancel', openPayment, async (req, res, next) => {
  try {
    showResult(res, await finish(req.simulated, 'CANCELLED', 'Cancelled by the customer (simulated)'));
  } catch (err) {
    next(err);
  }
});

export default router;
