import { z } from 'zod';
import {
  getCart,
  addCartItem,
  updateCartItemQty,
  removeCartItem,
  clearCart,
  getCustomerById,
  listPendingMatchableOrders,
} from '../services/dataStore.js';
import { calculateIndividualNormalBill, calculateSmartWindowPricing } from '../services/pricingEngine.js';

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50).optional().default(1),
});

const updateQtySchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

async function buildCartResponse(customerId) {
  const cart = await getCart(customerId);
  const normalBill = calculateIndividualNormalBill(cart.subtotalPaise);

  // Privacy-safe pool check: expose ONLY anonymized waiting order subtotal & zone metadata,
  // never the other customer's product list or private contact details.
  const customer = await getCustomerById(customerId);
  const pendingOthers = (await listPendingMatchableOrders()).filter(
    (o) =>
      o.customerId !== customerId &&
      (!customer || (o.deliveryZone === customer.deliveryZone && o.fulfilmentStore === customer.defaultStore))
  );

  const partnerOrder = pendingOthers[0] || null;
  const eligibilityPreview = calculateSmartWindowPricing({
    subtotalAPaise: cart.subtotalPaise,
    subtotalBPaise: partnerOrder ? partnerOrder.productSubtotalPaise : 0,
    matchSucceeded: false,
  });

  return {
    ...cart,
    normalBill,
    poolSummary: {
      hasWaitingCompatibleOrder: Boolean(partnerOrder),
      waitingWindow: partnerOrder ? partnerOrder.deliveryWindow : null,
      waitingOrderZone: partnerOrder ? partnerOrder.deliveryZone : customer?.deliveryZone || null,
      waitingOrderStore: partnerOrder ? partnerOrder.fulfilmentStore : customer?.defaultStore || null,
      waitingOrderValuePaise: partnerOrder ? partnerOrder.productSubtotalPaise : 0,
    },
    eligibilityPreview,
  };
}

export async function getCustomerCart(req, res) {
  const data = await buildCartResponse(req.params.customerId);
  res.json({ success: true, data });
}

export async function addItemToCart(req, res) {
  const { productId, quantity } = addItemSchema.parse(req.body);
  const updated = await addCartItem(req.params.customerId, productId, quantity);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Product not found' });
  }
  const data = await buildCartResponse(req.params.customerId);
  res.status(201).json({ success: true, data });
}

export async function patchCartItem(req, res) {
  const { quantity } = updateQtySchema.parse(req.body);
  const updated = await updateCartItemQty(req.params.customerId, req.params.productId, quantity);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Cart item not found' });
  }
  const data = await buildCartResponse(req.params.customerId);
  res.json({ success: true, data });
}

export async function deleteCartItem(req, res) {
  await removeCartItem(req.params.customerId, req.params.productId);
  const data = await buildCartResponse(req.params.customerId);
  res.json({ success: true, data });
}

export async function emptyCustomerCart(req, res) {
  await clearCart(req.params.customerId);
  const data = await buildCartResponse(req.params.customerId);
  res.json({ success: true, data });
}
