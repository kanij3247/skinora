import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { safeReturnPath, useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { useStore } from '../context/ShoppingCartContext.jsx';
import useFinishCustomerLogin from '../hooks/useFinishCustomerLogin.js';
import { AuthShell, FormMessage, PasswordInput } from '../components/CustomerAuthParts.jsx';

/** /login — customer login with email OR mobile number (separate from the admin login at /admin). */
export default function CustomerLoginPage() {
  const { customer, authReady, login } = useCustomerAuth();
  const { openBag } = useStore();
  const finish = useFinishCustomerLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const fromCheckout = params.get('next') === 'checkout';
  const backTo = safeReturnPath(params.get('from'), '/shop');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Already logged in? Go on to where the customer wanted to go.
  useEffect(() => {
    if (!authReady || !customer || submitting) return;
    navigate(safeReturnPath(params.get('from'), '/account'), { replace: true });
    if (fromCheckout) openBag('checkout');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, customer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your email or mobile number and your password.');
      return;
    }
    setSubmitting(true);
    try {
      const c = await login(identifier.trim(), password);
      await finish(c, `Welcome back, ${c.name.split(' ')[0]}.`);
    } catch (err) {
      setError(err.message || 'Could not log in. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Customer account"
      title="Log in"
      intro="Welcome back. Log in to check out, see your orders and keep your bag in your account."
      notice={
        fromCheckout && (
          <FormMessage type="info">
            Please log in or create an account to complete your order. Your bag is kept safe.
          </FormMessage>
        )
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <FormMessage>{error}</FormMessage>

        <div className="field">
          <label htmlFor="login-id">Email or mobile number</label>
          <input
            id="login-id"
            className="input"
            autoComplete="username"
            placeholder="you@example.com or 01XXXXXXXXX"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-wine auth-submit" disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <div className="auth-switch">
        New to Skinora?{' '}
        <Link to={`/register${location.search}`} className="auth-link">
          Create an account
        </Link>
      </div>
      <Link to={backTo} className="auth-back">
        ← Continue shopping
      </Link>
    </AuthShell>
  );
}
