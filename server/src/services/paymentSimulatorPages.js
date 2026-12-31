import crypto from 'crypto';

/** HTML pages of the LOCAL payment simulator. They say clearly that this is not SSLCOMMERZ. */

export const TEST_OTP = '123456';

/** Payment methods (no real account details are ever asked for). cardType has the same form as SSLCOMMERZ's card_type. */
export const METHODS = {
  bkash: { label: 'bKash', cardType: 'BKASH-BKash' },
  nagad: { label: 'Nagad', cardType: 'NAGAD-Nagad' },
  rocket: { label: 'Rocket', cardType: 'ROCKET-Rocket' },
  card: { label: 'Card (VISA)', cardType: 'VISA-Test Bank' },
  bank: { label: 'Internet banking', cardType: 'INTERNET BANKING-Test Bank' }
};

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

const taka = (amount) => `৳${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

const STYLE = `
*{box-sizing:border-box}
body{margin:0;background:#f6f1ea;color:#2d2422;font:15px/1.5 system-ui,"Segoe UI",sans-serif}
.sim{background:#fff3c4;border-bottom:1px solid #e0c36a;color:#5c4708;padding:10px 16px;text-align:center;font-size:13.5px}
main{max-width:480px;margin:28px auto;background:#fff;border:1px solid #e6dcd0;border-radius:10px;overflow:hidden}
header{background:#8b2d3a;color:#fff;padding:18px 22px}
h1{font-size:19px;margin:0}
h2{font-size:14px;margin:0 0 10px}
.sum{display:flex;justify-content:space-between;gap:12px;padding:14px 22px;background:#faf6f0;border-bottom:1px solid #e6dcd0}
.sum strong{font-size:20px;white-space:nowrap}
.in{padding:18px 22px}
.opts{display:grid;gap:8px;margin:0 0 18px;padding:0;border:0}
.two{grid-template-columns:1fr 1fr}
.opts label{display:flex;gap:9px;align-items:flex-start;border:1px solid #d9cec1;border-radius:7px;padding:9px 11px;cursor:pointer}
.opts label:has(input:checked){border-color:#8b2d3a;background:#fbeff0}
button{width:100%;padding:12px;border-radius:7px;border:1px solid #8b2d3a;background:#8b2d3a;color:#fff;font-family:inherit;font-size:15px;font-weight:600;cursor:pointer}
button.alt{background:#fff;color:#8b2d3a;margin-top:9px}
a{color:#8b2d3a}
:focus-visible{outline:3px solid #d58a94;outline-offset:2px}
input[type=text]{width:100%;padding:12px;font-size:20px;letter-spacing:.3em;text-align:center;border:1px solid #bfb2a4;border-radius:7px;margin:8px 0 14px}
.err{background:#f8e3e5;border:1px solid #dca7ad;color:#8b2029;padding:9px 12px;border-radius:7px;margin-bottom:12px}`;

function page(title, payment, inner, script = '') {
  const nonce = crypto.randomBytes(12).toString('base64');
  const summary = payment
    ? `<div class="sum"><span>${esc(payment.productName)}<br><small>Txn: ${esc(payment.tranId)}</small></span><strong>${taka(payment.amount)}</strong></div>`
    : '';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — local payment simulation</title><style>${STYLE}</style></head><body>
<div class="sim"><strong>LOCAL SIMULATION.</strong> This page is part of the Skinora project. It is not SSLCOMMERZ and no real money is charged.</div>
<main><header><h1>Skinora Payment Simulator</h1><small>SSLCOMMERZ-style test gateway for demonstration</small></header>
${summary}<div class="in">${inner}</div></main>${script ? `<script nonce="${nonce}">${script}</script>` : ''}</body></html>`;
  const csp = `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'`;
  return { html, csp };
}

const cancelButton = (base) =>
  `<form method="post" action="${base}/cancel"><button class="alt" id="sim-cancel">Cancel payment</button></form>`;

const radios = (name, options, columns = '') =>
  `<fieldset class="opts ${columns}">${Object.entries(options)
    .map(
      ([value, o], i) =>
        `<label><input type="radio" name="${name}" value="${value}"${i === 0 ? ' checked' : ''}><span>${esc(o.label)}</span></label>`
    )
    .join('')}</fieldset>`;

export const choosePage = (payment, base) =>
  page(
    'Choose how to pay',
    payment,
    `<form method="post" action="${base}/otp"><h2>Payment method</h2>${radios('method', METHODS, 'two')}
<button id="sim-continue">Continue</button></form>${cancelButton(base)}`
  );

export const otpPage = (payment, base, error = '') =>
  page(
    'Enter the code',
    payment,
    `${error ? `<div class="err" role="alert">${esc(error)}</div>` : ''}
<p>Paying with <strong>${esc(METHODS[payment.method].label)}</strong>.</p>
<form method="post" action="${base}/confirm"><label for="otp">One-time code (OTP). The test code is <strong>${TEST_OTP}</strong>.</label>
<input type="text" id="otp" name="otp" inputmode="numeric" maxlength="6" autocomplete="off" required autofocus>
<button id="sim-pay">Pay ${taka(payment.amount)}</button></form>${cancelButton(base)}`
  );

/** Sends the browser back to the shop with a form POST, like SSLCOMMERZ does. */
export const returnPage = (payment, url, fields) =>
  page(
    'Returning to the shop',
    payment,
    `<p>Returning to the shop…</p><form id="back" method="post" action="${esc(url)}">${Object.entries(fields)
      .map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`)
      .join('')}<button>Return to the shop</button></form>`,
    "document.getElementById('back').submit()"
  );

export const messagePage = (title, text) => page(title, null, `<h2>${esc(title)}</h2><p>${esc(text)}</p>`);
