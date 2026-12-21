import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const AppContext = createContext(null);
const ACTIVE_CUSTOMER_KEY = 'sdw_active_customer_id';

export function AppProvider({ children }) {
  const [customers, setCustomers] = useState([]);
  const [activeCustomerId, setActiveCustomerId] = useState(() => {
    try {
      return localStorage.getItem(ACTIVE_CUSTOMER_KEY) || 'cust-a';
    } catch {
      return 'cust-a';
    }
  });
  const [meta, setMeta] = useState(null);
  const [cart, setCart] = useState(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [pendingPool, setPendingPool] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [apiError, setApiError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const pushToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      setApiError(null);
      const [metaRes, custRes, poolRes] = await Promise.all([
        api.getMeta(),
        api.getCustomers(),
        api.getPendingPool(),
      ]);
      setMeta(metaRes.data);
      setCustomers(custRes.data || []);
      setPendingPool(poolRes.data || []);
    } catch (err) {
      setApiError(err.message || 'Unable to connect to the backend API.');
    }
  }, []);

  const refreshCart = useCallback(async (custId = activeCustomerId) => {
    if (!custId) return;
    setCartLoading(true);
    try {
      const [cartRes, poolRes] = await Promise.all([
        api.getCart(custId),
        api.getPendingPool(),
      ]);
      setCart(cartRes.data);
      setPendingPool(poolRes.data || []);
    } catch (err) {
      console.error('Failed to load cart:', err);
    } finally {
      setCartLoading(false);
    }
  }, [activeCustomerId]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    refreshCart(activeCustomerId);
  }, [activeCustomerId, refreshCart, refreshTick]);

  const switchCustomer = useCallback(
    (customerId) => {
      setActiveCustomerId(customerId);
      try {
        localStorage.setItem(ACTIVE_CUSTOMER_KEY, customerId);
      } catch {
        // ignore storage errors
      }
      const target = customers.find((c) => c.userId === customerId);
      pushToast(`Switched to ${target?.name || customerId} (independent cart & orders)`, 'info');
    },
    [customers, pushToast]
  );

  const addItem = useCallback(
    async (productId, quantity = 1, productName = 'Item') => {
      try {
        const res = await api.addToCart(activeCustomerId, productId, quantity);
        setCart(res.data);
        pushToast(`Added ${productName} to cart`);
        return res.data;
      } catch (err) {
        pushToast(err.message, 'error');
        throw err;
      }
    },
    [activeCustomerId, pushToast]
  );

  const updateItemQty = useCallback(
    async (productId, quantity) => {
      try {
        const res = await api.updateCartQty(activeCustomerId, productId, quantity);
        setCart(res.data);
        return res.data;
      } catch (err) {
        pushToast(err.message, 'error');
        throw err;
      }
    },
    [activeCustomerId, pushToast]
  );

  const removeItem = useCallback(
    async (productId, productName = 'Item') => {
      try {
        const res = await api.removeFromCart(activeCustomerId, productId);
        setCart(res.data);
        pushToast(`Removed ${productName} from cart`, 'info');
        return res.data;
      } catch (err) {
        pushToast(err.message, 'error');
        throw err;
      }
    },
    [activeCustomerId, pushToast]
  );

  const clearActiveCart = useCallback(async () => {
    try {
      const res = await api.clearCart(activeCustomerId);
      setCart(res.data);
      pushToast('Cart cleared', 'info');
      return res.data;
    } catch (err) {
      pushToast(err.message, 'error');
      throw err;
    }
  }, [activeCustomerId, pushToast]);

  const resetAllDemoData = useCallback(async () => {
    try {
      await api.resetDemo();
      setRefreshTick((t) => t + 1);
      pushToast('Demo reset! Customer A: ₹45, Customer B: ₹54.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast]);

  const activeCustomer = customers.find((c) => c.userId === activeCustomerId) || null;
  const cartItemCount = cart?.totalQuantity || 0;

  return (
    <AppContext.Provider
      value={{
        customers,
        activeCustomerId,
        activeCustomer,
        switchCustomer,
        meta,
        cart,
        cartLoading,
        cartItemCount,
        pendingPool,
        apiError,
        refreshCart,
        refreshAll: () => setRefreshTick((t) => t + 1),
        addItem,
        updateItemQty,
        removeItem,
        clearActiveCart,
        resetAllDemoData,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
