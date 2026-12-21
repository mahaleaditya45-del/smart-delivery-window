import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  DELIVERY_ZONES,
  FULFILMENT_STORES,
  DELIVERY_WINDOWS,
  PRICING,
  ORDER_STATUSES,
  paiseToRupees,
} from '../config/constants.js';
import { getDBMode } from '../config/db.js';
import { ensureInitialized, resetDemoState } from '../services/dataStore.js';
import { getProducts, getCategories, getProduct } from '../controllers/productController.js';
import { getCustomers, getCustomer } from '../controllers/customerController.js';
import {
  getCustomerCart,
  addItemToCart,
  patchCartItem,
  deleteCartItem,
  emptyCustomerCart,
} from '../controllers/cartController.js';
import {
  placeOrder,
  getOrder,
  getCustomerOrders,
  updateOrderStatus,
  handleFallbackDecision,
} from '../controllers/orderController.js';
import {
  getPendingPool,
  getMatch,
  getAllMatches,
  runMatching,
  getSimulatorScenarios,
  simulateMatching,
} from '../controllers/matchingController.js';
import { calculatePricing } from '../controllers/pricingController.js';
import { getDashboardAnalytics } from '../controllers/dashboardController.js';

const router = express.Router();

// Health & Meta
router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    await ensureInitialized();
    res.json({
      success: true,
      status: 'ok',
      service: 'smart-delivery-window-api',
      databaseMode: getDBMode(),
      timestamp: new Date().toISOString(),
    });
  })
);

router.get(
  '/meta',
  asyncHandler(async (_req, res) => {
    await ensureInitialized();
    res.json({
      success: true,
      data: {
        databaseMode: getDBMode(),
        zones: DELIVERY_ZONES,
        stores: FULFILMENT_STORES,
        windows: DELIVERY_WINDOWS,
        orderStatuses: ORDER_STATUSES,
        pricingRules: {
          normalDeliveryFee: paiseToRupees(PRICING.NORMAL_DELIVERY_FEE_PAISE),
          handlingFee: paiseToRupees(PRICING.HANDLING_FEE_PAISE),
          smallCartFee: paiseToRupees(PRICING.SMALL_CART_FEE_PAISE),
          thresholdMatch: paiseToRupees(PRICING.THRESHOLD_MATCH_PAISE),
          thresholdFreeDelivery: paiseToRupees(PRICING.THRESHOLD_FREE_DELIVERY_PAISE),
          sharedDeliveryFee: paiseToRupees(PRICING.SHARED_DELIVERY_FEE_PAISE),
        },
        disclaimer:
          'Smart Delivery Window is an independent innovation challenge prototype and is NOT an official Swiggy system. All tariffs, rider tracking, and routes are illustrative simulations.',
      },
    });
  })
);

router.post(
  '/demo/reset',
  asyncHandler(async (_req, res) => {
    await resetDemoState();
    res.json({
      success: true,
      message: 'Demo data reset to initial state (Customer A: ₹45, Customer B: ₹54).',
    });
  })
);

// Products (register /categories BEFORE /:id)
router.get('/products/categories', asyncHandler(getCategories));
router.get('/products', asyncHandler(getProducts));
router.get('/products/:id', asyncHandler(getProduct));

// Customers
router.get('/customers', asyncHandler(getCustomers));
router.get('/customers/:id', asyncHandler(getCustomer));

// Cart
router.get('/cart/:customerId', asyncHandler(getCustomerCart));
router.post('/cart/:customerId/items', asyncHandler(addItemToCart));
router.patch('/cart/:customerId/items/:productId', asyncHandler(patchCartItem));
router.delete('/cart/:customerId/items/:productId', asyncHandler(deleteCartItem));
router.delete('/cart/:customerId', asyncHandler(emptyCustomerCart));

// Orders (register /customer/:customerId BEFORE /:id)
router.post('/orders', asyncHandler(placeOrder));
router.get('/orders/customer/:customerId', asyncHandler(getCustomerOrders));
router.get('/orders/:id', asyncHandler(getOrder));
router.patch('/orders/:id/status', asyncHandler(updateOrderStatus));
router.post('/orders/:id/fallback', asyncHandler(handleFallbackDecision));

// Matching (register static routes BEFORE /:matchId)
router.get('/matching/pending', asyncHandler(getPendingPool));
router.get('/matching/scenarios', asyncHandler(getSimulatorScenarios));
router.get('/matching/all', asyncHandler(getAllMatches));
router.post('/matching/run', asyncHandler(runMatching));
router.post('/matching/simulate', asyncHandler(simulateMatching));
router.get('/matching/:matchId', asyncHandler(getMatch));

// Pricing
router.post('/pricing/calculate', asyncHandler(calculatePricing));

// Dashboard Analytics
router.get('/dashboard/analytics', asyncHandler(getDashboardAnalytics));

export default router;
