/**
 * Checks the SSLCOMMERZ SANDBOX connection with the settings in server/.env.
 * While the local simulation is on, it checks that the simulator runs and whether the real sandbox answers again.
 *
 * Usage (from the project root):   npm run check-payment
 *
 * - No order is created and the database is not used. No money is involved: it refuses to run in live mode.
 * - The store ID and password are never printed.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const { findPaymentsByTranId, gatewayUrl, getPaymentConfig, initPayment, newTranId, SANDBOX_URL, validatePayment } = await import(
  '../src/services/sslcommerzService.js'
);

const line = (ok, text) => console.log(`${ok ? '[OK]  ' : '[FAIL]'} ${text}`);

async function main() {
  const config = getPaymentConfig();
  if (config.mode === 'live') {
    line(false, 'SSLCOMMERZ_IS_LIVE is true. This check is only for the sandbox.');
    return false;
  }

  if (config.mode === 'simulation') {
    console.log('Mode: LOCAL SIMULATION (not connected to SSLCOMMERZ).');
    const runs = await fetch(gatewayUrl(), { signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false);
    line(runs && config.enabled, runs ? 'The local simulator is running.' : 'The local simulator does not answer. Is the backend running?');
    const back = await fetch(SANDBOX_URL, { signal: AbortSignal.timeout(20000), redirect: 'manual' }).then(() => true, () => false);
    console.log(back ? "[INFO] SSLCOMMERZ's real sandbox answers again." : "[INFO] SSLCOMMERZ's real sandbox does not answer.");
    process.exit(runs && config.enabled ? 0 : 1);
  }

  // 1. Is the sandbox server answering at all? (any HTTP answer counts)
  const url = gatewayUrl();
  try {
    await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'manual' });
    line(true, `The sandbox server answers (${url}).`);
  } catch (err) {
    line(false, `The sandbox server does not answer (${url}): ${err.cause?.code || err.name}. Try again later.`);
    return false;
  }

  // 2. Are the store ID and password there?
  if (!config.enabled) {
    line(false, 'SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD are missing in server/.env.');
    return false;
  }
  line(true, 'Store ID and password are set.');

  // 3. Does SSLCOMMERZ accept them? Opens a test payment page that nobody pays.
  const orderNumber = `SKN-${String(Date.now()).slice(-10)}`;
  const tranId = newTranId(orderNumber);
  const started = await initPayment({
    orderNumber,
    total: 100,
    area: 'inside_dhaka',
    customerName: 'Connection Test',
    phone: '01700000000',
    address: 'Connection test, Dhaka',
    items: [{ quantity: 1 }],
    payment: { tranId }
  });
  line(started.ok, started.ok ? 'A test payment page was opened (not paid).' : `No payment page: ${started.reason}`);
  if (!started.ok) return false;

  // 4. Do the two checking APIs answer?
  try {
    await findPaymentsByTranId(tranId);
    line(true, 'The Transaction Query API answers.');
    const answer = await validatePayment('connection-test');
    line(Boolean(answer?.status), 'The Validation API answers.');
    return Boolean(answer?.status);
  } catch (err) {
    line(false, `Payments could not be checked: ${err.message}`);
    return false;
  }
}

const ok = await main();
console.log(ok ? '\nSSLCOMMERZ sandbox is ready.' : '\nSSLCOMMERZ sandbox is NOT ready.');
process.exitCode = ok ? 0 : 1;
