import React from 'react';

/** True for orders paid (or being paid) online with SSLCOMMERZ. */
export const isOnlineOrder = (order) => order?.paymentMethod === 'Online Payment';

/**
 * Plain-words payment state of an order, for the customer and the admin.
 * Cash on Delivery orders (and older orders without a payment status) are collected by the courier.
 * tone: 'ok' | 'warn' | 'bad' | 'neutral'
 */
export function paymentInfo(order) {
  if (!order) return { label: '', tone: 'neutral' };
  if (!isOnlineOrder(order)) {
    if (order.status === 'Delivered') return { label: 'Paid on delivery', tone: 'ok' };
    if (order.status === 'Cancelled') return { label: 'Not charged', tone: 'neutral' };
    return { label: 'Pay on delivery', tone: 'neutral' };
  }
  switch (order.paymentStatus) {
    case 'Paid':
      return { label: 'Paid online', tone: 'ok' };
    case 'Failed':
      return { label: 'Payment failed', tone: 'bad' };
    case 'Cancelled':
      return { label: 'Payment cancelled', tone: 'bad' };
    default:
      return { label: 'Awaiting payment', tone: 'warn' };
  }
}

/** "bKash", "VISA" … from SSLCOMMERZ's card_type (e.g. "BKASH-BKash", "VISA-Dutch Bangla"). */
export function paidWith(order) {
  const t = order?.payment?.cardType || '';
  if (!t) return '';
  const [brand, bank] = t.split('-');
  return bank && bank.toLowerCase() !== brand.toLowerCase() ? `${brand} (${bank})` : brand;
}

/** Who handled the online payment. */
export const onlineProvider = (order) => (order?.payment?.mode === 'simulation' ? 'Local simulation' : 'SSLCOMMERZ');

/** Label for payments without real money ('' for live payments). mode: 'simulation' | 'sandbox' | 'live' */
export function testPaymentLabel(mode) {
  if (mode === 'simulation') return 'Local payment simulation — not a real SSLCOMMERZ payment, no money is charged';
  if (mode === 'sandbox') return 'Test payment (SSLCOMMERZ sandbox) — no real money is charged';
  return '';
}

export function PaymentBadge({ order }) {
  const { label, tone } = paymentInfo(order);
  return <span className={`pay-badge is-${tone}`}>{label}</span>;
}
