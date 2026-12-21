import { z } from 'zod';
import {
  DELIVERY_ZONES,
  FULFILMENT_STORES,
  DELIVERY_WINDOWS,
  ORDER_STATUSES,
  EXTRA_ORDER_STATUSES,
} from '../config/constants.js';
import {
  getCart,
  clearCart,
  createOrder,
  getOrderById,
  listOrdersByCustomer,
  listPendingMatchableOrders,
  updateOrder,
  acquireMatchLock,
  releaseMatchLock,
  createMatch,
  updateMatch,
  generateId,
} from '../services/dataStore.js';
import { calculateIndividualNormalBill } from '../services/pricingEngine.js';
import { evaluateOrderMatch } from '../services/matchingEngine.js';

const validZones = DELIVERY_ZONES.map((z) => z.id);
const validStores = FULFILMENT_STORES.map((s) => s.id);
const validWindows = DELIVERY_WINDOWS.map((w) => w.id);

const createOrderSchema = z.object({
  customerId: z.string().min(1),
  customerName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits'),
  address: z.string().trim().min(6).max(200),
  deliveryZone: z.enum(validZones),
  fulfilmentStore: z.enum(validStores),
  deliveryOption: z.enum(['normal', 'smart_window']),
  deliveryWindow: z.string().optional(),
  fallbackPreference: z.enum(['auto_normal', 'manual_confirm']).optional().default('manual_confirm'),
});

const statusUpdateSchema = z.object({
  status: z.enum([
    ...ORDER_STATUSES,
    EXTRA_ORDER_STATUSES.AWAITING_MANUAL_FALLBACK,
    EXTRA_ORDER_STATUSES.NORMAL_DELIVERY_FALLBACK,
    EXTRA_ORDER_STATUSES.CANCELLED,
  ]),
  note: z.string().max(240).optional(),
});

const fallbackDecisionSchema = z.object({
  action: z.enum(['proceed_normal', 'cancel']),
});

/**
 * Attempts to atomically match a target smart-window order against waiting orders.
 * Returns { matched, match, evaluation, partnerOrderRef }.
 */
export async function attemptAutoMatch(targetOrder, options = {}) {
  const candidates = await listPendingMatchableOrders(targetOrder.orderId);
  const differentCustomerCandidates = candidates.filter(
    (c) => c.customerId !== targetOrder.customerId
  );

  if (differentCustomerCandidates.length === 0) {
    return {
      matched: false,
      match: null,
      evaluation: null,
      reason: 'No other customer order is currently waiting in the Smart Delivery Window pool.',
      checkedCandidates: 0,
    };
  }

  let bestRejection = null;

  for (const candidate of differentCustomerCandidates) {
    const evaluation = evaluateOrderMatch(candidate, targetOrder, options);

    if (evaluation.matched) {
      // Atomic lock to prevent duplicate matches on concurrent requests
      const locked = await acquireMatchLock(candidate.orderId, targetOrder.orderId);
      if (!locked) {
        continue; // Candidate was matched by another concurrent request
      }

      try {
        const matchId = generateId('MATCH');
        const riderLabel = `Rider R-${100 + Math.floor(Math.random() * 90)} (Simulated)`;
        const { pricing } = evaluation;

        const matchRecord = await createMatch({
          matchId,
          orderAId: candidate.orderId,
          orderBId: targetOrder.orderId,
          deliveryZone: targetOrder.deliveryZone,
          fulfilmentStore: targetOrder.fulfilmentStore,
          deliveryWindow: targetOrder.deliveryWindow,
          combinedProductValuePaise: evaluation.combinedProductValuePaise,
          conditions: evaluation.conditions,
          sharedRouteStatus: 'Scheduled Shared Route',
          appliedPricingTier: evaluation.appliedPricingTier,
          combinedDeliveryFeePaise: pricing.sharedDeliveryFeePaise,
          normalCombinedDeliveryCostPaise: pricing.originalBills.combinedDeliveryAndSmallCartPaise,
          totalSavingsPaise: pricing.savings.totalSavingsPaise,
          riderLabel,
          routeSummary: evaluation.routeSummary,
          matchedAt: new Date(),
        });

        const now = new Date();
        const tierText =
          evaluation.appliedPricingTier === 'free_delivery'
            ? 'Free Delivery unlocked (≥ ₹149 combined)'
            : '₹15 Shared Delivery unlocked (₹7.50 each, ≥ ₹99 combined)';

        const updatedA = await updateOrder(candidate.orderId, {
          orderStatus: 'Orders Matched',
          matchingStatus: 'matched',
          matchId,
          matchedPartnerOrderRef: targetOrder.orderId,
          sharedRouteStatus: 'Scheduled Shared Route',
          pricingTier: evaluation.appliedPricingTier,
          deliveryFeePaise: pricing.revisedBills.customerA.deliveryFeePaise,
          handlingFeePaise: pricing.revisedBills.customerA.handlingFeePaise,
          smallCartFeePaise: pricing.revisedBills.customerA.smallCartFeePaise,
          discountPaise: pricing.savings.customerAPaise,
          finalAmountPaise: pricing.revisedBills.customerA.finalAmountPaise,
          savingsPaise: pricing.savings.customerAPaise,
          riderLabel,
          failureReason: null,
          estimatedDeliveryText: `${candidate.deliveryWindow} • Shared Route (Simulated)`,
          statusHistory: [
            ...(candidate.statusHistory || []),
            { status: 'Compatible Order Found', note: 'A compatible order joined your window.', timestamp: now },
            { status: 'Orders Matched', note: `${tierText}. Separate package & bill preserved.`, timestamp: now },
          ],
        });

        const updatedB = await updateOrder(targetOrder.orderId, {
          orderStatus: 'Orders Matched',
          matchingStatus: 'matched',
          matchId,
          matchedPartnerOrderRef: candidate.orderId,
          sharedRouteStatus: 'Scheduled Shared Route',
          pricingTier: evaluation.appliedPricingTier,
          deliveryFeePaise: pricing.revisedBills.customerB.deliveryFeePaise,
          handlingFeePaise: pricing.revisedBills.customerB.handlingFeePaise,
          smallCartFeePaise: pricing.revisedBills.customerB.smallCartFeePaise,
          discountPaise: pricing.savings.customerBPaise,
          finalAmountPaise: pricing.revisedBills.customerB.finalAmountPaise,
          savingsPaise: pricing.savings.customerBPaise,
          riderLabel,
          failureReason: null,
          estimatedDeliveryText: `${targetOrder.deliveryWindow} • Shared Route (Simulated)`,
          statusHistory: [
            ...(targetOrder.statusHistory || []),
            { status: 'Compatible Order Found', note: 'Compatible waiting order found in pool.', timestamp: now },
            { status: 'Orders Matched', note: `${tierText}. Separate package & bill preserved.`, timestamp: now },
          ],
        });

        return {
          matched: true,
          match: matchRecord,
          evaluation,
          updatedOrders: { orderA: updatedA, orderB: updatedB },
          checkedCandidates: differentCustomerCandidates.length,
        };
      } catch (err) {
        await releaseMatchLock(candidate.orderId, targetOrder.orderId);
        throw err;
      }
    } else if (!bestRejection || evaluation.passedCount > bestRejection.passedCount) {
      bestRejection = evaluation;
    }
  }

  return {
    matched: false,
    match: null,
    evaluation: bestRejection,
    reason: bestRejection?.primaryFailureReason || 'No compatible order satisfied all 6 matching conditions.',
    checkedCandidates: differentCustomerCandidates.length,
  };
}

export async function placeOrder(req, res) {
  const payload = createOrderSchema.parse(req.body);
  const cart = await getCart(payload.customerId);

  if (!cart || !cart.items || cart.items.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Your shopping cart is empty. Add products before placing an order.',
    });
  }

  if (payload.deliveryOption === 'smart_window' && !validWindows.includes(payload.deliveryWindow)) {
    return res.status(400).json({
      success: false,
      error: 'Please select a valid Smart Delivery Window slot.',
    });
  }

  const normalBill = calculateIndividualNormalBill(cart.subtotalPaise);
  const isSmart = payload.deliveryOption === 'smart_window';
  const orderId = generateId('SDW');
  const now = new Date();

  const initialOrder = {
    orderId,
    customerId: payload.customerId,
    customerName: payload.customerName,
    phone: payload.phone,
    address: payload.address,
    items: cart.items,
    productSubtotalPaise: cart.subtotalPaise,
    totalWeightKg: cart.totalWeightKg || 0.5,

    deliveryOption: payload.deliveryOption,
    deliveryZone: payload.deliveryZone,
    fulfilmentStore: payload.fulfilmentStore,
    deliveryWindow: isSmart ? payload.deliveryWindow : 'Instant (Normal)',
    fallbackPreference: payload.fallbackPreference,

    orderStatus: isSmart ? 'Searching for Compatible Order' : 'Order Placed',
    matchingStatus: isSmart ? 'searching' : 'not_applicable',
    matchId: null,
    matchedPartnerOrderRef: null,
    sharedRouteStatus: null,
    pricingTier: 'normal',

    deliveryFeePaise: normalBill.deliveryFeePaise,
    handlingFeePaise: normalBill.handlingFeePaise,
    smallCartFeePaise: normalBill.smallCartFeePaise,
    discountPaise: 0,
    finalAmountPaise: normalBill.finalAmountPaise,
    normalFinalAmountPaise: normalBill.finalAmountPaise,
    savingsPaise: 0,

    isLockedForMatch: false,
    estimatedDeliveryText: isSmart
      ? `${payload.deliveryWindow} • Waiting for compatible match (Simulated)`
      : '20–30 mins • Individual Delivery (Simulated)',
    riderLabel: isSmart ? null : `Rider R-${120 + Math.floor(Math.random() * 50)} (Simulated)`,
    failureReason: null,
    statusHistory: [
      {
        status: 'Order Placed',
        note: isSmart
          ? `Smart Delivery Window (${payload.deliveryWindow}) selected.`
          : 'Normal individual delivery selected.',
        timestamp: now,
      },
      ...(isSmart
        ? [
            {
              status: 'Searching for Compatible Order',
              note: `Scanning pending orders in ${payload.deliveryZone} • ${payload.fulfilmentStore}.`,
              timestamp: now,
            },
          ]
        : []),
    ],
    isSeededDemo: false,
  };

  let created = await createOrder(initialOrder);
  await clearCart(payload.customerId);

  let matchingResult = null;
  if (isSmart) {
    matchingResult = await attemptAutoMatch(created);
    if (matchingResult.matched) {
      created = matchingResult.updatedOrders.orderB;
    } else if (matchingResult.evaluation) {
      created = await updateOrder(orderId, {
        failureReason: matchingResult.reason,
      });
    }
  }

  // IMPORTANT: Never return partner's private order/items/phone/address in customer checkout response.
  const sanitizedMatching = matchingResult
    ? {
        matched: matchingResult.matched,
        matchId: matchingResult.match?.matchId || null,
        appliedPricingTier: matchingResult.match?.appliedPricingTier || 'normal',
        routeSummary: matchingResult.match?.routeSummary || null,
        combinedProductValuePaise: matchingResult.evaluation?.combinedProductValuePaise ?? null,
        conditions: matchingResult.evaluation?.conditions || [],
        explanation: matchingResult.evaluation?.explanation || matchingResult.reason,
        checkedCandidates: matchingResult.checkedCandidates,
        partnerOrderRef: matchingResult.match?.orderAId || null,
      }
    : null;

  res.status(201).json({
    success: true,
    data: {
      order: created,
      matching: sanitizedMatching,
    },
  });
}

export async function getOrder(req, res) {
  const order = await getOrderById(req.params.id);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  res.json({ success: true, data: order });
}

export async function getCustomerOrders(req, res) {
  const orders = await listOrdersByCustomer(req.params.customerId);
  res.json({ success: true, count: orders.length, data: orders });
}

export async function updateOrderStatus(req, res) {
  const { status, note } = statusUpdateSchema.parse(req.body);
  const existing = await getOrderById(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }

  const patch = {
    orderStatus: status,
    statusHistory: [
      ...(existing.statusHistory || []),
      {
        status,
        note: note || `Simulated status updated to "${status}".`,
        timestamp: new Date(),
      },
    ],
  };

  if (status === 'Rider Assigned') {
    patch.sharedRouteStatus = existing.matchId ? 'Rider Assigned' : null;
  } else if (status === 'Out for Delivery') {
    patch.sharedRouteStatus = existing.matchId ? 'Out for Shared Delivery' : null;
  } else if (status === 'Delivered') {
    patch.sharedRouteStatus = existing.matchId ? 'Completed' : null;
  } else if (status === EXTRA_ORDER_STATUSES.CANCELLED) {
    patch.matchingStatus = 'cancelled';
    patch.isLockedForMatch = true;
  }

  const updated = await updateOrder(req.params.id, patch);

  if (existing.matchId && patch.sharedRouteStatus) {
    await updateMatch(existing.matchId, { sharedRouteStatus: patch.sharedRouteStatus });
  }

  res.json({ success: true, data: updated });
}

export async function handleFallbackDecision(req, res) {
  const { action } = fallbackDecisionSchema.parse(req.body);
  const existing = await getOrderById(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }

  if (existing.matchingStatus !== 'searching') {
    return res.status(400).json({
      success: false,
      error: 'Fallback decision is only applicable to orders currently waiting for a match.',
    });
  }

  const now = new Date();
  if (action === 'cancel') {
    const updated = await updateOrder(existing.orderId, {
      orderStatus: EXTRA_ORDER_STATUSES.CANCELLED,
      matchingStatus: 'cancelled',
      isLockedForMatch: true,
      estimatedDeliveryText: 'Order cancelled — removed from matching pool.',
      statusHistory: [
        ...(existing.statusHistory || []),
        {
          status: EXTRA_ORDER_STATUSES.CANCELLED,
          note: 'Customer cancelled order after no compatible match was found.',
          timestamp: now,
        },
      ],
    });
    return res.json({ success: true, data: updated });
  }

  // proceed_normal: apply explicit normal charges (never silently!)
  const normalBill = calculateIndividualNormalBill(existing.productSubtotalPaise);
  const updated = await updateOrder(existing.orderId, {
    orderStatus: EXTRA_ORDER_STATUSES.NORMAL_DELIVERY_FALLBACK,
    matchingStatus: 'fallback_normal',
    isLockedForMatch: true,
    pricingTier: 'normal',
    deliveryFeePaise: normalBill.deliveryFeePaise,
    handlingFeePaise: normalBill.handlingFeePaise,
    smallCartFeePaise: normalBill.smallCartFeePaise,
    discountPaise: 0,
    finalAmountPaise: normalBill.finalAmountPaise,
    savingsPaise: 0,
    riderLabel: `Rider R-${140 + Math.floor(Math.random() * 40)} (Simulated)`,
    estimatedDeliveryText: '25–35 mins • Normal Individual Delivery (Simulated)',
    statusHistory: [
      ...(existing.statusHistory || []),
      {
        status: EXTRA_ORDER_STATUSES.NORMAL_DELIVERY_FALLBACK,
        note: 'Customer confirmed proceeding with normal delivery charges.',
        timestamp: now,
      },
    ],
  });
  res.json({ success: true, data: updated });
}
