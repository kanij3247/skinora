import crypto from 'crypto';

/**
 * SSLCOMMERZ online payments (Bangladesh): Card, bKash, Nagad, Rocket and internet banking on one hosted page.
 *
 * Sandbox (test) mode is the default: NO real money is ever charged. Settings in server/.env:
 *   SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWORD   — from your free sandbox account (developer.sslcommerz.com/registration)
 *   SSLCOMMERZ_IS_LIVE=false                           — only "true" switches to the real (live) gateway
 *   SERVER_PUBLIC_URL=http://localhost:5000           — this backend's address, for the return URLs
 * Online payment is switched off automatically while the store ID or password is missing.
 * Check the connection with:  npm run check-payment
 *
 * LOCAL SIMULATION (SSLCOMMERZ_SIMULATOR=true): for demonstrations while the sandbox is not available. The same code
 * below then talks to our own simulator (routes/paymentSimulatorRoutes.js) instead of SSLCOMMERZ, with its own store ID
 * and password (SSLCOMMERZ_SIMULATOR_STORE_ID / _PASSWORD). It is never used in live or production mode.
 *
 * How a payment is confirmed (no IPN / ngrok needed on localhost):
 *   1. The backend asks SSLCOMMERZ for a payment page (initPayment) and the customer is sent there.
 *   2. After paying, SSLCOMMERZ sends the customer's BROWSER back to our success / fail / cancel URL.
 *      The browser is on this computer, so http://localhost works.
 *   3. The backend never trusts that return alone: it asks SSLCOMMERZ's validation API (validatePayment)
 *      and checks the status, transaction id, amount and currency before marking the order Paid.
 */

export const SANDBOX_URL = 'https://sandbox.sslcommerz.com';
const LIVE_URL = 'https://securepay.sslcommerz.com';
const TIMEOUT_MS = 20000;

const isLive = () => String(process.env.SSLCOMMERZ_IS_LIVE || '').trim().toLowerCase() === 'true';

/** The simulator's own store ID and password. They are NOT SSLCOMMERZ credentials. */
export function simulatorCredentials() {
  return {
    storeId: String(process.env.SSLCOMMERZ_SIMULATOR_STORE_ID || '').trim(),
    storePassword: String(process.env.SSLCOMMERZ_SIMULATOR_STORE_PASSWORD || '').trim()
  };
}

/** True while the local simulation is on. Simulated payments are free, so it only works on this computer. */
export function isSimulation() {
  return (
    String(process.env.SSLCOMMERZ_SIMULATOR || '').trim().toLowerCase() === 'true' &&
    !isLive() &&
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(serverPublicUrl())
  );
}

/** Who checks the payments, for messages shown to people. */
export const gatewayName = () => (isSimulation() ? 'The local payment simulator' : 'SSLCOMMERZ');

function credentials() {
  if (isSimulation()) return simulatorCredentials();
  return {
    storeId: String(process.env.SSLCOMMERZ_STORE_ID || '').trim(),
    storePassword: String(process.env.SSLCOMMERZ_STORE_PASSWORD || '').trim()
  };
}

/** Automated tests only: a fake gateway on this computer. Ignored in live mode and for non-local addresses. */
function testGatewayUrl() {
  const u = String(process.env.SSLCOMMERZ_TEST_GATEWAY_URL || '').trim();
  return /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(u) ? u : '';
}

export function gatewayUrl() {
  if (isLive()) return LIVE_URL;
  if (isSimulation()) return `${serverPublicUrl()}/sslcommerz-simulator`;
  return testGatewayUrl() || SANDBOX_URL;
}

export function getPaymentConfig() {
  const { storeId, storePassword } = credentials();
  return {
    enabled: Boolean(storeId && storePassword),
    mode: paymentMode(),
    provider: isSimulation() ? 'Local simulation' : 'SSLCOMMERZ'
  };
}

export const paymentMode = () => (isLive() ? 'live' : isSimulation() ? 'simulation' : 'sandbox');

export function serverPublicUrl() {
  return String(process.env.SERVER_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/+$/, '');
}

export function clientUrl() {
  const first = String(process.env.CLIENT_ORIGIN || '').split(',')[0].trim();
  return (first || 'http://localhost:5173').replace(/\/+$/, '');
}

/** A transaction id nobody can guess: "<orderNumber>-<8 random hex characters>". */
export const newTranId = (orderNumber) => `${orderNumber}-${crypto.randomBytes(4).toString('hex')}`;

/** Order number inside a transaction id, or '' if the id does not look like ours. */
export function orderNumberFromTranId(tranId) {
  const m = /^(SKN-\d{4,12})-[a-f0-9]{8}$/i.exec(String(tranId || ''));
  return m ? m[1].toUpperCase() : '';
}

async function callGateway(url, options = {}) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${gatewayName()} answered with something unexpected (HTTP ${res.status}).`);
  }
}

/** The payment page must really be SSLCOMMERZ's (or, when switched on, the local simulator / test gateway). */
function isTrustedGatewayPage(pageUrl) {
  try {
    const u = new URL(pageUrl);
    if (isSimulation()) return u.href.startsWith(`${gatewayUrl()}/pay/`);
    const test = testGatewayUrl();
    if (test && !isLive() && u.origin === test) return true;
    return u.protocol === 'https:' && (u.hostname === 'sslcommerz.com' || u.hostname.endsWith('.sslcommerz.com'));
  } catch {
    return false;
  }
}

/**
 * Starts a payment for an order. Returns { ok: true, url } (the SSLCOMMERZ payment page)
 * or { ok: false, reason }.
 */
export async function initPayment(order, customer) {
  const { storeId, storePassword } = credentials();
  if (!storeId || !storePassword) return { ok: false, reason: 'Online payment is not set up.' };

  const back = `${serverPublicUrl()}/api/payments/sslcommerz`;
  const city = order.area === 'inside_dhaka' ? 'Dhaka' : 'Bangladesh';
  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
  const fields = {
    store_id: storeId,
    store_passwd: storePassword,
    total_amount: Number(order.total).toFixed(2),
    currency: 'BDT',
    tran_id: order.payment.tranId,
    success_url: `${back}/success`,
    fail_url: `${back}/fail`,
    cancel_url: `${back}/cancel`,
    // No ipn_url: SSLCOMMERZ's server cannot reach localhost. Payments are confirmed with the validation API instead.
    cus_name: order.customerName,
    cus_email: customer?.email || 'customer@skinora.local',
    cus_add1: order.address.slice(0, 200),
    cus_city: city,
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: order.phone,
    shipping_method: 'YES',
    num_of_item: String(itemCount),
    ship_name: order.customerName,
    ship_add1: order.address.slice(0, 200),
    ship_city: city,
    ship_postcode: '1000',
    ship_country: 'Bangladesh',
    product_name: `Skinora order ${order.orderNumber}`.slice(0, 250),
    product_category: 'Skincare',
    product_profile: 'physical-goods',
    value_a: order.orderNumber
  };

  try {
    const data = await callGateway(`${gatewayUrl()}/gwprocess/v4/api.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString()
    });
    if (String(data.status).toUpperCase() === 'SUCCESS' && isTrustedGatewayPage(data.GatewayPageURL)) {
      return { ok: true, url: data.GatewayPageURL };
    }
    return { ok: false, reason: data.failedreason || `${gatewayName()} did not open a payment session.` };
  } catch (err) {
    return { ok: false, reason: err.name === 'TimeoutError' ? `${gatewayName()} did not answer in time.` : err.message };
  }
}

/** Asks SSLCOMMERZ about one payment (by the val_id it sent back). Throws if it cannot be reached. */
export async function validatePayment(valId) {
  const { storeId, storePassword } = credentials();
  const qs = new URLSearchParams({ val_id: valId, store_id: storeId, store_passwd: storePassword, v: '1', format: 'json' });
  return callGateway(`${gatewayUrl()}/validator/api/validationserverAPI.php?${qs}`);
}

/** All payment attempts SSLCOMMERZ knows for one of our transaction ids. Throws if it cannot be reached. */
export async function findPaymentsByTranId(tranId) {
  const { storeId, storePassword } = credentials();
  const qs = new URLSearchParams({ tran_id: tranId, store_id: storeId, store_passwd: storePassword, format: 'json' });
  const data = await callGateway(`${gatewayUrl()}/validator/api/merchantTransIDvalidationAPI.php?${qs}`);
  // Refused (e.g. wrong password or an inactive store) is NOT the same as "no payment found".
  if (data.APIConnect && data.APIConnect !== 'DONE') throw new Error(`${gatewayName()} refused the check (${data.APIConnect}).`);
  return Array.isArray(data.element) ? data.element : [];
}

export const isSuccessfulStatus = (s) => ['VALID', 'VALIDATED'].includes(String(s || '').toUpperCase());

/** SSLCOMMERZ sends risk_level 1 for a payment it finds suspicious: the money arrived, but check before shipping. */
export const isRiskyPayment = (data) => Number(data?.risk_level) === 1;

/**
 * Checks a validation answer against OUR order. Returns '' when everything matches,
 * otherwise the reason it does not.
 */
export function paymentProblem(data, order) {
  if (!data || !isSuccessfulStatus(data.status)) return `Payment not valid (status: ${data?.status || 'unknown'}).`;
  if (data.tran_id !== order.payment?.tranId) return 'The payment belongs to a different transaction.';
  const currency = String(data.currency_type || data.currency || '').toUpperCase();
  if (currency !== 'BDT') return `Unexpected currency (${currency || 'none'}).`;
  const paid = Number(data.currency_amount ?? data.amount);
  if (!Number.isFinite(paid) || Math.abs(paid - Number(order.total)) > 0.01) {
    return `Amount mismatch: paid ${data.currency_amount ?? data.amount}, order total ${order.total}.`;
  }
  return '';
}
