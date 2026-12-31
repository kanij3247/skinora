import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, CUSTOMER_LOGOUT_EVENT, CUSTOMER_TOKEN_KEY } from '../api/backendApi.js';

/**
 * Customer login memory (separate from the admin login).
 * - The customer token is kept in this browser's localStorage under "skinora_customer_token".
 * - customer: { id, name, email, phone, createdAt } or null (visitor).
 * - authReady: false until a saved token has been checked with the server.
 * - source: 'restore' (logged in from an earlier visit) or 'login' (just logged in / registered).
 */
const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [source, setSource] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  // true when a saved login turned out to be expired (the shopping bag belongs to that account)
  const [sessionExpired, setSessionExpired] = useState(false);

  const endSession = useCallback((expired = false) => {
    localStorage.removeItem(CUSTOMER_TOKEN_KEY);
    setCustomer(null);
    setSource(null);
    if (expired) setSessionExpired(true);
  }, []);

  // On page load: check a saved login
  useEffect(() => {
    if (!localStorage.getItem(CUSTOMER_TOKEN_KEY)) {
      setAuthReady(true);
      return;
    }
    api.customer
      .me()
      .then((res) => {
        setCustomer(res.customer);
        setSource('restore');
      })
      .catch((err) => {
        if (err.status === 401) endSession(true);
      })
      .finally(() => setAuthReady(true));
  }, [endSession]);

  // Any customer request answered "login expired" ends the session
  useEffect(() => {
    const onEnded = () => endSession(true);
    window.addEventListener(CUSTOMER_LOGOUT_EVENT, onEnded);
    return () => window.removeEventListener(CUSTOMER_LOGOUT_EVENT, onEnded);
  }, [endSession]);

  const startSession = (res) => {
    localStorage.setItem(CUSTOMER_TOKEN_KEY, res.token);
    setSessionExpired(false);
    setSource('login');
    setCustomer(res.customer);
    return res.customer;
  };

  const login = async (identifier, password) => startSession(await api.customer.login(identifier, password));
  const register = async (form) => startSession(await api.customer.register(form));
  const logout = () => endSession(false);

  const value = {
    customer,
    isLoggedIn: Boolean(customer),
    authReady,
    source,
    sessionExpired,
    clearSessionExpired: () => setSessionExpired(false),
    login,
    register,
    logout,
    setCustomer
  };

  return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>;
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used inside CustomerAuthProvider');
  return ctx;
}

/**
 * Only allow returning to a page on THIS site (prevents redirects to other websites),
 * and never back to the login / register pages themselves.
 */
export function safeReturnPath(path, fallback = '/') {
  const ok =
    typeof path === 'string' &&
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.startsWith('/\\') &&
    !/^\/(login|register)(\/|\?|#|$)/.test(path);
  return ok ? path : fallback;
}
