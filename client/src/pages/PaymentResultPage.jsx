import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock3, RefreshCw, XCircle } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka, useStore } from '../context/ShoppingCartContext.jsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { paidWith, testPaymentLabel } from '../utils/paymentHelpers.jsx';

/**
 * /payment/result?order=SKN-…&result=paid|failed|cancelled|pending|unknown
 *
 * SSLCOMMERZ sends the customer back here (through the backend, which checks the payment first).
 * The page does NOT trust the "result" in the address: it loads the order from the server and shows
 * the payment status saved there. The bag is emptied only when the server says the order is Paid.
 */
export default function PaymentResultPage() {
  const [params] = useSearchParams();
  const orderNumber = (params.get('order') || '').toUpperCase();
  const { customer, authReady } = useCustomerAuth();
  const { clearBag, openBag } = useStore();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const bagCleared = useRef(false);

  const load = useCallback(() => {
    if (!orderNumber) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api.customer
      .getOrder(orderNumber)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.status === 404 ? 'This order was not found in your account.' : err.message))
      .finally(() => setLoading(false));
  }, [orderNumber]);

  useEffect(() => {
    if (authReady && customer) load();
    else if (authReady) setLoading(false);
  }, [authReady, customer, load]);

  // Paid → the bag has been bought: empty it (once).
  useEffect(() => {
    if (order?.paymentStatus === 'Paid' && !bagCleared.current) {
      bagCleared.current = true;
      clearBag();
    }
  }, [order, clearBag]);

  let view;
  if (!orderNumber) {
    view = (
      <ResultCard icon={<XCircle size={44} />} tone="bad" eyebrow="Payment" title="We couldn't find this payment">
        <p>The payment page did not tell us which order this was. If money was taken, please contact us with your mobile number.</p>
        <Actions primary={{ to: '/account/orders', label: 'My orders' }} />
      </ResultCard>
    );
  } else if (authReady && !customer) {
    view = (
      <ResultCard icon={<Clock3 size={44} />} tone="warn" eyebrow={`Order ${orderNumber}`} title="Please log in to see your payment">
        <p>Log in to your Skinora account to see the payment status of this order.</p>
        <Actions primary={{ to: '/login', label: 'Log in' }} />
      </ResultCard>
    );
  } else if (loading && !order) {
    view = <div className="payment-result-loading">Checking your payment…</div>;
  } else if (error) {
    view = (
      <ResultCard icon={<XCircle size={44} />} tone="bad" eyebrow={`Order ${orderNumber}`} title="We couldn't load this order">
        <p>{error}</p>
        <Actions primary={{ to: '/account/orders', label: 'My orders' }} />
      </ResultCard>
    );
  } else if (order?.paymentStatus === 'Paid') {
    const method = paidWith(order);
    view = (
      <ResultCard icon={<CheckCircle2 size={44} />} tone="ok" eyebrow="Payment successful" title={`Thank you, ${order.customerName}`}>
        <p>Your payment was received and your order is now being prepared.</p>
        <dl className="payment-result-facts">
          <div><dt>Order number</dt><dd><strong>{order.orderNumber}</strong></dd></div>
          <div><dt>Amount paid</dt><dd>{formatTaka(order.payment?.amount || order.total)}</dd></div>
          {method && <div><dt>Paid with</dt><dd>{method}</dd></div>}
          {order.payment?.paidAt && <div><dt>Paid on</dt><dd>{new Date(order.payment.paidAt).toLocaleString()}</dd></div>}
        </dl>
        {testPaymentLabel(order.payment?.mode) && <div className="pay-test-badge">{testPaymentLabel(order.payment.mode)}</div>}
        <Actions primary={{ to: `/account/orders/${order.orderNumber}`, label: 'View my order' }} secondary={{ to: '/shop', label: 'Continue shopping' }} />
      </ResultCard>
    );
  } else if (order && ['Failed', 'Cancelled'].includes(order.paymentStatus)) {
    const cancelled = order.paymentStatus === 'Cancelled';
    view = (
      <ResultCard
        icon={<XCircle size={44} />}
        tone="bad"
        eyebrow={`Order ${order.orderNumber}`}
        title={cancelled ? 'Payment cancelled' : 'Payment failed'}
      >
        <p>
          {cancelled ? 'You cancelled the payment.' : 'The payment did not go through.'} No money was taken and this
          order has been cancelled. Your bag is still saved — you can try again or choose Cash on Delivery.
        </p>
        {testPaymentLabel(order.payment?.mode) && <div className="pay-test-badge">{testPaymentLabel(order.payment.mode)}</div>}
        <div className="payment-result-actions">
          <button type="button" className="btn btn-wine" onClick={() => openBag('checkout')}>
            Try again
          </button>
          <Link to="/shop" className="btn btn-outline">
            Continue shopping
          </Link>
        </div>
      </ResultCard>
    );
  } else {
    view = (
      <ResultCard icon={<Clock3 size={44} />} tone="warn" eyebrow={`Order ${orderNumber}`} title="We're confirming your payment">
        <p>
          We have not received a confirmation from the payment provider yet. If you completed the payment, it will
          show here shortly — you don't need to pay again.
        </p>
        <div className="payment-result-actions">
          <button type="button" className="btn btn-wine" onClick={load} disabled={loading}>
            <RefreshCw size={14} /> {loading ? 'Checking…' : 'Check again'}
          </button>
          <Link to={`/account/orders/${orderNumber}`} className="btn btn-outline">
            View my order
          </Link>
        </div>
      </ResultCard>
    );
  }

  return <section className="wrap payment-result">{view}</section>;
}

function ResultCard({ icon, tone, eyebrow, title, children }) {
  return (
    <div className={`payment-result-card is-${tone}`} role="status">
      <div className="payment-result-icon">{icon}</div>
      <div className="eyebrow no-line">{eyebrow}</div>
      <h1 className="payment-result-title">{title}</h1>
      {children}
    </div>
  );
}

function Actions({ primary, secondary }) {
  return (
    <div className="payment-result-actions">
      <Link to={primary.to} className="btn btn-wine">
        {primary.label}
      </Link>
      {secondary && (
        <Link to={secondary.to} className="btn btn-outline">
          {secondary.label}
        </Link>
      )}
    </div>
  );
}
