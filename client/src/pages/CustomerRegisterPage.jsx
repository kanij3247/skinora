import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { safeReturnPath, useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { useStore } from '../context/ShoppingCartContext.jsx';
import useFinishCustomerLogin from '../hooks/useFinishCustomerLogin.js';
import { AuthShell, FieldError, FormMessage, PasswordInput } from '../components/CustomerAuthParts.jsx';
import { PASSWORD_MIN, normalizeBdPhone, registrationProblems } from '../utils/customerAccountHelpers.js';

const EMPTY = { name: '', email: '', phone: '', password: '', confirmPassword: '' };

/** /register — create a customer account. The customer is logged in automatically afterwards. */
export default function CustomerRegisterPage() {
  const { customer, authReady, register } = useCustomerAuth();
  const { openBag } = useStore();
  const finish = useFinishCustomerLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const fromCheckout = params.get('next') === 'checkout';
  const backTo = safeReturnPath(params.get('from'), '/shop');

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authReady || !customer || submitting) return;
    navigate(safeReturnPath(params.get('from'), '/account'), { replace: true });
    if (fromCheckout) openBag('checkout');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, customer]);

  const set = (key) => (e) => {
    const next = { ...form, [key]: e.target.value };
    setForm(next);
    if (touched) setErrors(registrationProblems(next));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setTouched(true);
    const problems = registrationProblems(form);
    setErrors(problems);
    if (Object.keys(problems).length) {
      setMessage('Please correct the highlighted fields.');
      return;
    }
    setSubmitting(true);
    try {
      const c = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: normalizeBdPhone(form.phone),
        password: form.password,
        confirmPassword: form.confirmPassword
      });
      await finish(c, `Welcome to Skinora, ${c.name.split(' ')[0]}! Your account is ready.`);
    } catch (err) {
      setErrors(err.errors || {});
      setMessage(err.message || 'Could not create your account. Please try again.');
      setSubmitting(false);
    }
  };

  const field = (key, label, input, hint) => (
    <div className="field">
      <label htmlFor={`reg-${key}`}>{label}</label>
      {input}
      {hint && !errors[key] && <div className="field-hint">{hint}</div>}
      <FieldError id={`reg-${key}-error`} text={errors[key]} />
    </div>
  );
  const inputProps = (key) => ({
    id: `reg-${key}`,
    className: `input${errors[key] ? ' is-invalid' : ''}`,
    value: form[key],
    onChange: set(key),
    'aria-invalid': errors[key] ? 'true' : undefined,
    'aria-describedby': errors[key] ? `reg-${key}-error` : undefined
  });

  const duplicate = /already exists/i.test(message);

  return (
    <AuthShell
      eyebrow="New customer"
      title="Create account"
      intro="Browse freely — an account is only needed to place an order. It takes less than a minute."
      notice={
        fromCheckout && (
          <FormMessage type="info">
            Create an account to complete your order. Your bag is kept safe.
          </FormMessage>
        )
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {message && (
          <FormMessage>
            {message}
            {duplicate && (
              <>
                {' '}
                <Link to={`/login${location.search}`} className="auth-link">
                  Log in
                </Link>
              </>
            )}
          </FormMessage>
        )}

        {field('name', 'Full name *', <input {...inputProps('name')} autoComplete="name" />)}
        {field('email', 'Email address *', <input {...inputProps('email')} type="email" autoComplete="email" placeholder="you@example.com" />)}
        {field(
          'phone',
          'Mobile number *',
          <input {...inputProps('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />,
          'Bangladesh mobile number, e.g. 01712345678'
        )}
        <div className="auth-two-col">
          {field(
            'password',
            'Password *',
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              value={form.password}
              onChange={set('password')}
              invalid={Boolean(errors.password)}
              describedBy={errors.password ? 'reg-password-error' : undefined}
            />,
            `At least ${PASSWORD_MIN} characters, with a letter and a number`
          )}
          {field(
            'confirmPassword',
            'Confirm password *',
            <PasswordInput
              id="reg-confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              invalid={Boolean(errors.confirmPassword)}
              describedBy={errors.confirmPassword ? 'reg-confirmPassword-error' : undefined}
            />
          )}
        </div>

        <button type="submit" className="btn btn-wine auth-submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <div className="auth-switch">
        Already have an account?{' '}
        <Link to={`/login${location.search}`} className="auth-link">
          Log in
        </Link>
      </div>
      <Link to={backTo} className="auth-back">
        ← Continue shopping
      </Link>
    </AuthShell>
  );
}
