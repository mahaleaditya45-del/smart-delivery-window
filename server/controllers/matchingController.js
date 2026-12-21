import { z } from 'zod';
import {
  getMatchById,
  listMatches,
  listPendingMatchableOrders,
  getOrderById,
} from '../services/dataStore.js';
import { evaluateOrderMatch } from '../services/matchingEngine.js';
import { attemptAutoMatch } from './orderController.js';
import { SIMULATOR_SCENARIOS } from '../data/seedData.js';
import { toPaise } from '../services/pricingEngine.js';

const runMatchSchema = z.object({
  orderId: z.string().min(1).optional(),
  riderCapacityAvailable: z.boolean().optional().default(true),
  routeFeasible: z.boolean().optional().default(true),
});

const simulateSchema = z.object({
  subtotalA: z.number().min(0).max(50000),
  subtotalB: z.number().min(0).max(50000),
  zoneA: z.string().min(1),
  zoneB: z.string().min(1),
  storeA: z.string().min(1),
  storeB: z.string().min(1),
  windowA: z.string().min(1),
  windowB: z.string().min(1),
  weightA: z.number().min(0.1).max(20).optional().default(0.7),
  weightB: z.number().min(0.1).max(20).optional().default(0.7),
  riderCapacityAvailable: z.boolean().optional().default(true),
  routeFeasible: z.boolean().optional().default(true),
  estimatedDetourKm: z.number().min(0).max(20).optional().default(1.4),
});

export async function getPendingPool(_req, res) {
  const pending = await listPendingMatchableOrders();
  // Privacy-safe pool summary: NO product names, phone numbers, or street addresses exposed!
  const safePending = pending.map((o) => ({
    orderId: o.orderId,
    customerLabel: o.customerId === 'cust-a' ? 'Customer A' : o.customerId === 'cust-b' ? 'Customer B' : 'Customer',
    deliveryZone: o.deliveryZone,
    fulfilmentStore: o.fulfilmentStore,
    deliveryWindow: o.deliveryWindow,
    productSubtotalPaise: o.productSubtotalPaise,
    totalWeightKg: o.totalWeightKg,
    fallbackPreference: o.fallbackPreference,
    createdAt: o.createdAt,
  }));
  res.json({ success: true, count: safePending.length, data: safePending });
}

export async function getMatch(req, res) {
  const match = await getMatchById(req.params.matchId);
  if (!match) {
    return res.status(404).json({ success: false, error: 'Match record not found' });
  }
  res.json({ success: true, data: match });
}

export async function getAllMatches(_req, res) {
  const matches = await listMatches();
  res.json({ success: true, count: matches.length, data: matches });
}

export async function runMatching(req, res) {
  const { orderId, riderCapacityAvailable, routeFeasible } = runMatchSchema.parse(req.body || {});
  const pending = await listPendingMatchableOrders();

  let targetOrder = null;
  if (orderId) {
    targetOrder = await getOrderById(orderId);
    if (!targetOrder) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    if (targetOrder.matchingStatus !== 'searching') {
      return res.status(400).json({
        success: false,
        error: `Order ${orderId} is not eligible for matching (current status: ${targetOrder.matchingStatus}).`,
      });
    }
  } else {
    targetOrder = pending[pending.length - 1] || null;
  }

  if (!targetOrder) {
    return res.status(200).json({
      success: true,
      data: {
        matched: false,
        reason: 'There are no pending Smart Delivery Window orders waiting in the pool.',
        checkedCandidates: 0,
      },
    });
  }

  const result = await attemptAutoMatch(targetOrder, {
    riderCapacityAvailable,
    routeFeasible,
  });

  res.json({
    success: true,
    data: {
      matched: result.matched,
      match: result.match,
      evaluation: result.evaluation,
      reason: result.reason || null,
      checkedCandidates: result.checkedCandidates,
    },
  });
}

export async function getSimulatorScenarios(_req, res) {
  res.json({ success: true, data: SIMULATOR_SCENARIOS });
}

export async function simulateMatching(req, res) {
  const input = simulateSchema.parse(req.body);
  const orderA = {
    orderId: 'SIM-ORD-A',
    productSubtotalPaise: toPaise(input.subtotalA),
    deliveryZone: input.zoneA,
    fulfilmentStore: input.storeA,
    deliveryWindow: input.windowA,
    totalWeightKg: input.weightA,
  };
  const orderB = {
    orderId: 'SIM-ORD-B',
    productSubtotalPaise: toPaise(input.subtotalB),
    deliveryZone: input.zoneB,
    fulfilmentStore: input.storeB,
    deliveryWindow: input.windowB,
    totalWeightKg: input.weightB,
  };

  const result = evaluateOrderMatch(orderA, orderB, {
    riderCapacityAvailable: input.riderCapacityAvailable,
    routeFeasible: input.routeFeasible,
    estimatedDetourKm: input.estimatedDetourKm,
  });

  res.json({ success: true, data: result });
}
