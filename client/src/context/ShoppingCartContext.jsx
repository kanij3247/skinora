import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/backendApi.js';
import { useCustomerAuth } from './CustomerAuthContext.jsx';

const StoreContext = createContext(null);
const BAG_STORAGE_KEY = 'skinora_bag_v1';

/** What is sent to the server for a bag line — never the price (the server looks prices up itself). */
const toRawItem = (i) => ({
  productId: i.productId,
  variantLabel: i.variantLabel,
  quantity: i.quantity
});

export function formatTaka(amount) {
  const num = Math.round(Number(amount) || 0);
  return `৳\u202F${num.toLocaleString('en-IN')}`; // \u202F = a thin space, so ৳ does not touch the number
}

export function StoreProvider({ children }) {
  const [bag, setBag] = useState(() => {
    try {
      const raw = localStorage.getItem(BAG_STORAGE_KEY);
      // Only real products: routine sets left in a browser from before they were removed are dropped
      return raw ? JSON.parse(raw).filter((i) => i.productId) : [];
    } catch {
      return [];
    }
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerView, setDrawerView] = useState('bag'); // 'bag' | 'checkout' | 'success'
  const [lastOrder, setLastOrder] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [toast, setToast] = useState(null);

  // ---- Customer accounts: the bag is saved in the account while a customer is logged in ----
  const { customer, authReady, source, sessionExpired, clearSessionExpired } = useCustomerAuth();
  const bagRef = useRef(bag);
  bagRef.current = bag;
  // id of the customer whose account the bag is currently saved to (null = visitor bag)
  const syncedCustomerId = useRef(null);

  /**
   * Right after login / registration: combine this browser's bag with the bag saved in the account.
   * The server removes duplicates (adds quantities), limits quantities to the stock and fills in real prices.
   * Nothing is removed from the bag if the server cannot be reached.
   */
  const mergeBagWithAccount = useCallback(async (customerId) => {
    try {
      const res = await api.customer.mergeCart(bagRef.current.map(toRawItem));
      setBag(res.items || []);
      syncedCustomerId.current = customerId;
      return res;
    } catch {
      syncedCustomerId.current = customerId; // keep the bag in the browser; later changes are saved
      return null;
    }
  }, []);

  // Logged in from an earlier visit: this browser's bag already is the account's bag
  useEffect(() => {
    if (customer && source === 'restore' && !syncedCustomerId.current) syncedCustomerId.current = customer.id;
  }, [customer, source]);

  // Logged out (or the login expired): the bag belongs to the account and stays saved there,
  // so it is removed from this browser. It comes back after the next login.
  useEffect(() => {
    if (!authReady || customer) return;
    if (syncedCustomerId.current || sessionExpired) {
      syncedCustomerId.current = null;
      setBag([]);
      setDrawerOpen(false);
      if (sessionExpired) clearSessionExpired();
    }
  }, [customer, authReady, sessionExpired, clearSessionExpired]);

  // While logged in: save bag changes to the account (shortly after the last change)
  useEffect(() => {
    if (!customer || syncedCustomerId.current !== customer.id) return;
    const t = setTimeout(() => {
      api.customer.saveCart(bag.map(toRawItem)).catch(() => {});
    }, 500);
    return () => clearTimeout(t);
  }, [bag, customer]);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage errors
    }
  }, [bag]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (message) => {
    setToast(message);
  };

  // Prices can change while a product sits in the bag (for example a discount is added or removed in the
  // Admin Dashboard). When a logged-in customer opens the bag, the current prices are loaded from the server.
  // Orders are always charged at the server's current price, whatever the bag shows.
  const refreshBagPrices = () => {
    if (!customer || syncedCustomerId.current !== customer.id) return;
    api.customer
      .getCart()
      .then((res) => {
        const fresh = new Map((res.items || []).map((i) => [i.key, i.price]));
        setBag((prev) =>
          prev.some((i) => fresh.has(i.key) && fresh.get(i.key) !== i.price)
            ? prev.map((i) => (fresh.has(i.key) ? { ...i, price: fresh.get(i.key) } : i))
            : prev
        );
      })
      .catch(() => {});
  };

  const openBag = (view = 'bag') => {
    setDrawerView(view);
    setDrawerOpen(true);
    refreshBagPrices();
  };

  const closeBag = () => {
    setDrawerOpen(false);
  };

  const addToBag = (product, variantLabel, quantity = 1, { openDrawer = true, goCheckout = false } = {}) => {
    const qty = Math.max(1, Number(quantity) || 1);

    const variant =
      (product.variants || []).find((v) => v.label === variantLabel) || product.variants?.[0];
    if (!variant) return;

    const key = `${product._id}::${variant.label}`;
    setBag((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        const nextQty = Math.min(variant.stock || 99, existing.quantity + qty);
        return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty, price: variant.price } : i));
      }
      return [
        ...prev,
        {
          key,
          productId: product._id,
          name: product.name,
          slug: product.slug,
          image: product.images?.[0] || '/images/prod-cleanser-gel.jpg',
          variantLabel: variant.label,
          price: variant.price,
          maxStock: variant.stock || 99,
          quantity: Math.min(variant.stock || 99, qty)
        }
      ];
    });

    if (openDrawer) {
      openBag(goCheckout ? 'checkout' : 'bag');
    } else {
      showToast(`Added ${product.name} (${variant.label}) to bag`);
    }
  };

  const updateItemQty = (key, delta) => {
    setBag((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          const cap = item.maxStock || 99;
          return { ...item, quantity: Math.min(cap, next) };
        })
        .filter(Boolean)
    );
  };

  const removeItem = (key) => {
    setBag((prev) => prev.filter((item) => item.key !== key));
  };

  const clearBag = () => setBag([]);

  const bagCount = useMemo(
    () => bag.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [bag]
  );

  const bagSubtotal = useMemo(
    () => bag.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [bag]
  );

  const value = {
    bag,
    bagCount,
    bagSubtotal,
    drawerOpen,
    drawerView,
    setDrawerView,
    openBag,
    closeBag,
    addToBag,
    updateItemQty,
    removeItem,
    clearBag,
    lastOrder,
    setLastOrder,
    quickViewProduct,
    setQuickViewProduct,
    toast,
    showToast,
    mergeBagWithAccount
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
