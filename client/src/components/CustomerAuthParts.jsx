import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Package, ShieldCheck, ShoppingBag } from 'lucide-react';

/** Shared layout for the customer Login and Register pages: brand panel + form card. */
export function AuthShell({ eyebrow, title, intro, notice, children }) {
  return (
    <div className="wrap auth-page">
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{title}</span>
      </nav>

      <div className="auth-shell">
        <aside className="auth-brand" aria-label="Why create a Skinora account">
          <div className="logo-word auth-brand-logo">SKINORA</div>
          <p className="auth-brand-tag">Because Real Matters</p>
          <ul className="auth-benefits">
            <li>
              <ShoppingBag size={17} strokeWidth={1.5} />
              <span>Your bag is saved to your account</span>
            </li>
            <li>
              <Package size={17} strokeWidth={1.5} />
              <span>See every order and its delivery status</span>
            </li>
            <li>
              <ShieldCheck size={17} strokeWidth={1.5} />
              <span>Cash on Delivery — pay when your parcel arrives</span>
            </li>
          </ul>
        </aside>

        <section className="auth-card">
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="auth-title">{title}</h1>
          {intro && <p className="auth-intro">{intro}</p>}
          {notice}
          {children}
        </section>
      </div>
    </div>
  );
}

/** Password input with a Show / Hide button. */
export function PasswordInput({ id, value, onChange, autoComplete, invalid, describedBy, placeholder }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-wrap">
      <input
        id={id}
        className={`input${invalid ? ' is-invalid' : ''}`}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={describedBy}
        placeholder={placeholder}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        <span>{visible ? 'Hide' : 'Show'}</span>
      </button>
    </div>
  );
}

export function FieldError({ id, text }) {
  if (!text) return null;
  return (
    <div id={id} className="field-error" role="alert">
      {text}
    </div>
  );
}

export function FormMessage({ type = 'error', children }) {
  if (!children) return null;
  return (
    <div className={`form-message form-message-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
