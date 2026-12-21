const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data?.error ||
      (Array.isArray(data?.details) ? data.details.map((d) => d.message).join(', ') : null) ||
      `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export const api = {
  getMeta: () => request('/meta'),
  resetDemo: () => request('/demo/reset', { method: 'POST' }),

  // Products
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return request(`/products${query ? `?${query}` : ''}`);
  },
  getCategories: () => request('/products/categories'),
  getProduct: (id) => request(`/products/${id}`),

  // Customers
  getCustomers: () => request('/customers'),
  getCustomer: (id) => request(`/customers/${id}`),

  // Cart
  getCart: (customerId) => request(`/cart/${customerId}`),
  addToCart: (customerId, productId, quantity = 1) =>
    request(`/cart/${customerId}/items`, {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    }),
  updateCartQty: (customerId, productId, quantity) =>
    request(`/cart/${customerId}/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  removeFromCart: (customerId, productId) =>
    request(`/cart/${customerId}/items/${productId}`, {
      method: 'DELETE',
    }),
  clearCart: (customerId) => request(`/cart/${customerId}`, { method: 'DELETE' }),

  // Orders
  placeOrder: (payload) =>
    request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getCustomerOrders: (customerId) => request(`/orders/customer/${customerId}`),
  getOrder: (orderId) => request(`/orders/${orderId}`),
  updateOrderStatus: (orderId, status, note) =>
    request(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),
  submitFallbackDecision: (orderId, action) =>
    request(`/orders/${orderId}/fallback`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),

  // Matching
  getPendingPool: () => request('/matching/pending'),
  getMatchById: (matchId) => request(`/matching/${matchId}`),
  runMatching: (payload = {}) =>
    request('/matching/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSimulatorScenarios: () => request('/matching/scenarios'),
  simulateMatching: (payload) =>
    request('/matching/simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Pricing
  calculatePricing: (payload) =>
    request('/pricing/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Dashboard
  getDashboardAnalytics: () => request('/dashboard/analytics'),
};
