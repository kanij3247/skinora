const API_BASE = '/api';

function getAuthToken() {
  return localStorage.getItem('skinora_admin_token') || '';
}

// Customer accounts use their OWN token, kept separate from the admin token.
export const CUSTOMER_TOKEN_KEY = 'skinora_customer_token';
export const CUSTOMER_LOGOUT_EVENT = 'skinora:customer-session-ended';

function getCustomerToken() {
  return localStorage.getItem(CUSTOMER_TOKEN_KEY) || '';
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.auth) {
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (options.customer) {
    const token = getCustomerToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const { auth: _auth, customer: _customer, ...fetchOptions } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    ...fetchOptions,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    err.errors = data.errors;
    // A customer request was refused because the login expired → end the customer session everywhere.
    if (options.customer && res.status === 401 && getCustomerToken()) {
      window.dispatchEvent(new Event(CUSTOMER_LOGOUT_EVENT));
    }
    throw err;
  }
  return data;
}

export const api = {
  getProducts(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v));
      }
    });
    const query = qs.toString();
    return request(`/products${query ? `?${query}` : ''}`);
  },
  getProduct(slug) {
    return request(`/products/${encodeURIComponent(slug)}`);
  },
  getBanners() {
    return request('/banners');
  },
  /** The ONE homepage hero banner. Resolves to { banner } — banner is null when it is hidden. */
  getHeroBanner() {
    return request('/hero-banner');
  },
  /** Is online payment (SSLCOMMERZ) switched on? Resolves to { enabled, mode: 'simulation' | 'sandbox' | 'live', provider }. */
  getPaymentConfig() {
    return request('/payments/config');
  },
  // Placing an order needs a logged-in customer (the server checks the customer token).
  // payload.paymentMethod: 'cod' (default) or 'online' → the answer then has payment.redirectUrl (SSLCOMMERZ page).
  createOrder(payload) {
    return request('/orders', { method: 'POST', body: JSON.stringify(payload), customer: true });
  },
  trackOrder(orderNumber, phone) {
    const qs = new URLSearchParams({ orderNumber, phone }).toString();
    return request(`/orders/track?${qs}`);
  },
  sendContact(payload) {
    return request('/public/contact', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  /** Is the "Ask Skinora" AI chat switched on? Resolves to { enabled, maxLength }. */
  getAiChatConfig() {
    return request('/ai/config');
  },
  /** Ask the AI. messages: [{ role: 'user' | 'assistant', text }], the question last. Resolves to { reply, products }. */
  askAi(messages) {
    return request('/ai/chat', { method: 'POST', body: JSON.stringify({ messages }) });
  },
  login(email, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },
  me() {
    return request('/auth/me', { auth: true });
  },
  // ---- Customer accounts (separate from the admin login) ----
  customer: {
    register(payload) {
      return request('/customer/register', { method: 'POST', body: JSON.stringify(payload) });
    },
    login(identifier, password) {
      return request('/customer/login', { method: 'POST', body: JSON.stringify({ identifier, password }) });
    },
    me() {
      return request('/customer/me', { customer: true });
    },
    updateProfile(payload) {
      return request('/customer/me', { method: 'PUT', body: JSON.stringify(payload), customer: true });
    },
    changePassword(payload) {
      return request('/customer/me/password', { method: 'PUT', body: JSON.stringify(payload), customer: true });
    },
    getCart() {
      return request('/customer/cart', { customer: true });
    },
    saveCart(items) {
      return request('/customer/cart', { method: 'PUT', body: JSON.stringify({ items }), customer: true });
    },
    mergeCart(items) {
      return request('/customer/cart/merge', { method: 'POST', body: JSON.stringify({ items }), customer: true });
    },
    getOrders() {
      return request('/customer/orders', { customer: true });
    },
    getOrder(orderNumber) {
      return request(`/customer/orders/${encodeURIComponent(orderNumber)}`, { customer: true });
    },
    cancelOrder(orderNumber) {
      return request(`/customer/orders/${encodeURIComponent(orderNumber)}/cancel`, { method: 'POST', customer: true });
    }
  },

  admin: {
    getStats() {
      return request('/admin/stats', { auth: true });
    },
    /** AI Report. period: 'weekly' | 'monthly', language: 'en' | 'bn' */
    makeReport(period, language) {
      return request('/admin/ai-report', { method: 'POST', body: JSON.stringify({ period, language }), auth: true });
    },
    getProducts() {
      return request('/admin/products', { auth: true });
    },
    createProduct(payload) {
      return request('/admin/products', {
        method: 'POST',
        body: JSON.stringify(payload),
        auth: true
      });
    },
    updateProduct(id, payload) {
      return request(`/admin/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
        auth: true
      });
    },
    deleteProduct(id) {
      return request(`/admin/products/${id}`, { method: 'DELETE', auth: true });
    },
    /** Delete a category. Its products move to the category moveTo. Resolves to { moved }. */
    deleteCategory(name, moveTo) {
      const qs = new URLSearchParams({ moveTo }).toString();
      return request(`/admin/categories/${encodeURIComponent(name)}?${qs}`, { method: 'DELETE', auth: true });
    },
    /** Upload one image file. folder: 'products' (default) or 'banners'. Resolves to { url }. */
    uploadImage(file, folder = 'products') {
      const fd = new FormData();
      fd.append('image', file);
      return request(`/admin/upload?folder=${encodeURIComponent(folder)}`, {
        method: 'POST',
        body: fd,
        auth: true
      });
    },
    getBanners() {
      return request('/admin/banners', { auth: true });
    },
    getHeroBanner() {
      return request('/admin/hero-banner', { auth: true });
    },
    saveHeroBanner(payload) {
      return request('/admin/hero-banner', {
        method: 'PUT',
        body: JSON.stringify(payload),
        auth: true
      });
    },
    updateBanner(key, payload) {
      return request(`/admin/banners/${encodeURIComponent(key)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
        auth: true
      });
    },
    /** Ask SSLCOMMERZ again about an online order's payment. Resolves to { order, message }. */
    checkPayment(orderId) {
      return request(`/admin/payments/${orderId}/check`, { method: 'POST', auth: true });
    },
    getOrders(status = 'All') {
      const qs = status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : '';
      return request(`/admin/orders${qs}`, { auth: true });
    },
    updateOrderStatus(id, status) {
      return request(`/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
        auth: true
      });
    },
    deleteOrder(id) {
      return request(`/admin/orders/${id}`, { method: 'DELETE', auth: true });
    },
    getMessages() {
      return request('/admin/messages', { auth: true });
    },
    updateMessageStatus(id, status) {
      return request(`/admin/messages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
        auth: true
      });
    },
    deleteMessage(id) {
      return request(`/admin/messages/${id}`, { method: 'DELETE', auth: true });
    },
    deleteAllMessages() {
      return request('/admin/messages?confirm=DELETE_ALL_MESSAGES', { method: 'DELETE', auth: true });
    }
  }
};
