/**
 * Comprehensive verification suite for Smart Delivery Window core engines.
 * Verifies:
 *  - Mathematical Example 1 (₹45 + ₹54 = ₹99, Shared ₹15, Bills ₹61.50 & ₹70.50, Savings ₹105)
 *  - Mathematical Example 2 (₹100 + ₹60 = ₹160, Free Delivery, Bills ₹109 & ₹69, Savings ₹90)
 *  - Mathematical Example 3 (₹40 + ₹50 = ₹90, Ineligible, Bills ₹109 & ₹119, Combined ₹228)
 *  - All 7 Simulator Scenarios run through the actual matching engine
 *  - Seed product count (>= 25) and initial customer cart totals (₹45 & ₹54)
 *  - Atomic duplicate-match lock protection
 */

import assert from 'node:assert/strict';
import { calculateSmartWindowPricing, toPaise } from '../services/pricingEngine.js';
import { evaluateOrderMatch } from '../services/matchingEngine.js';
import { SEED_PRODUCTS, SEED_INITIAL_CARTS, SIMULATOR_SCENARIOS } from '../data/seedData.js';
import {
  ensureInitialized,
  acquireMatchLock,
  createOrder,
  resetDemoState,
} from '../services/dataStore.js';

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`  PASS: ${name}`);
  passed += 1;
}

console.log('\n=== Smart Delivery Window — Engine & Data Tests ===\n');

// 1. Seed dataset integrity
await test('Seed contains >= 25 products across all 9 categories', () => {
  assert.ok(SEED_PRODUCTS.length >= 25, `Expected >= 25 products, got ${SEED_PRODUCTS.length}`);
  const categories = new Set(SEED_PRODUCTS.map((p) => p.category));
  assert.equal(categories.size, 9, `Expected 9 categories, got ${categories.size}`);
});

await test('Initial demo carts equal exactly ₹45 (Customer A) and ₹54 (Customer B)', () => {
  const byId = new Map(SEED_PRODUCTS.map((p) => [p.productId, p]));
  const sumCart = (items) => items.reduce((s, i) => s + byId.get(i.productId).pricePaise * i.quantity, 0);
  const aPaise = sumCart(SEED_INITIAL_CARTS['cust-a']);
  const bPaise = sumCart(SEED_INITIAL_CARTS['cust-b']);
  assert.equal(aPaise, 4500, `Customer A cart expected 4500p (₹45), got ${aPaise}p`);
  assert.equal(bPaise, 5400, `Customer B cart expected 5400p (₹54), got ${bPaise}p`);
  assert.equal(aPaise + bPaise, 9900, 'Combined initial cart must equal ₹99');
});

// 2. Mathematical Examples
await test('Mathematical Example 1: ₹45 + ₹54 = ₹99 (Shared ₹15 delivery, savings ₹105)', () => {
  const p = calculateSmartWindowPricing({
    subtotalAPaise: 4500,
    subtotalBPaise: 5400,
    matchSucceeded: true,
  });
  assert.equal(p.combinedProductValue, 99);
  assert.equal(p.matchingEligible, true);
  assert.equal(p.freeDeliveryEligible, false);
  assert.equal(p.appliedTier, 'shared_15');
  assert.equal(p.sharedDeliveryFee, 15);
  assert.equal(p.originalBills.customerA.finalAmount, 114);
  assert.equal(p.originalBills.customerB.finalAmount, 123);
  assert.equal(p.originalBills.combined, 237);
  assert.equal(p.revisedBills.customerA.deliveryFee, 7.5);
  assert.equal(p.revisedBills.customerB.deliveryFee, 7.5);
  assert.equal(p.revisedBills.customerA.smallCartFee, 0);
  assert.equal(p.revisedBills.customerB.smallCartFee, 0);
  assert.equal(p.revisedBills.customerA.handlingFee, 9);
  assert.equal(p.revisedBills.customerB.handlingFee, 9);
  assert.equal(p.revisedBills.customerA.finalAmount, 61.5);
  assert.equal(p.revisedBills.customerB.finalAmount, 70.5);
  assert.equal(p.revisedBills.combined, 132);
  assert.equal(p.savings.totalSavings, 105);
});

await test('Mathematical Example 2: ₹100 + ₹60 = ₹160 (Free delivery, savings ₹90)', () => {
  const p = calculateSmartWindowPricing({
    subtotalAPaise: 10000,
    subtotalBPaise: 6000,
    matchSucceeded: true,
  });
  assert.equal(p.combinedProductValue, 160);
  assert.equal(p.matchingEligible, true);
  assert.equal(p.freeDeliveryEligible, true);
  assert.equal(p.appliedTier, 'free_delivery');
  assert.equal(p.sharedDeliveryFee, 0);
  assert.equal(p.originalBills.customerA.finalAmount, 139);
  assert.equal(p.originalBills.customerB.finalAmount, 129);
  assert.equal(p.originalBills.combined, 268);
  assert.equal(p.revisedBills.customerA.finalAmount, 109);
  assert.equal(p.revisedBills.customerB.finalAmount, 69);
  assert.equal(p.revisedBills.combined, 178);
  assert.equal(p.savings.totalSavings, 90);
});

await test('Mathematical Example 3: ₹40 + ₹50 = ₹90 (Ineligible, no savings)', () => {
  const p = calculateSmartWindowPricing({
    subtotalAPaise: 4000,
    subtotalBPaise: 5000,
    matchSucceeded: true, // Even if forced, engine MUST reject below ₹99!
  });
  assert.equal(p.combinedProductValue, 90);
  assert.equal(p.matchingEligible, false);
  assert.equal(p.appliedTier, 'normal');
  assert.equal(p.originalBills.customerA.finalAmount, 109);
  assert.equal(p.originalBills.customerB.finalAmount, 119);
  assert.equal(p.originalBills.combined, 228);
  assert.equal(p.revisedBills.combined, 228);
  assert.equal(p.savings.totalSavings, 0);
  assert.equal(p.amountToMatch, 9);
});

// 3. Mid-tier threshold boundary checks
await test('Boundary check: ₹148.99 stays in shared_15 tier, ₹149.00 unlocks free_delivery', () => {
  const p1 = calculateSmartWindowPricing({ subtotalAPaise: 10000, subtotalBPaise: 4899, matchSucceeded: true });
  assert.equal(p1.appliedTier, 'shared_15');
  assert.equal(p1.amountToFreeDeliveryPaise, 1);

  const p2 = calculateSmartWindowPricing({ subtotalAPaise: 10000, subtotalBPaise: 4900, matchSucceeded: true });
  assert.equal(p2.appliedTier, 'free_delivery');
  assert.equal(p2.sharedDeliveryFeePaise, 0);
});

// 4. All 7 Simulator Scenarios
for (const scenario of SIMULATOR_SCENARIOS) {
  await test(`Simulator ${scenario.code}: ${scenario.title}`, () => {
    const inp = scenario.inputs;
    const res = evaluateOrderMatch(
      {
        orderId: 'A',
        productSubtotalPaise: toPaise(inp.subtotalA),
        deliveryZone: inp.zoneA,
        fulfilmentStore: inp.storeA,
        deliveryWindow: inp.windowA,
        totalWeightKg: inp.weightA,
      },
      {
        orderId: 'B',
        productSubtotalPaise: toPaise(inp.subtotalB),
        deliveryZone: inp.zoneB,
        fulfilmentStore: inp.storeB,
        deliveryWindow: inp.windowB,
        totalWeightKg: inp.weightB,
      },
      {
        riderCapacityAvailable: inp.riderCapacityAvailable,
        routeFeasible: inp.routeFeasible,
      }
    );

    if (scenario.id === 'scenario-1') {
      assert.equal(res.matched, true);
      assert.equal(res.appliedPricingTier, 'shared_15');
      assert.equal(res.pricing.revisedBills.combined, 132);
    } else if (scenario.id === 'scenario-2') {
      assert.equal(res.matched, true);
      assert.equal(res.appliedPricingTier, 'free_delivery');
      assert.equal(res.pricing.revisedBills.combined, 178);
    } else {
      assert.equal(res.matched, false, `Expected ${scenario.code} to fail matching`);
      assert.ok(res.failedReasons.length > 0, 'Expected explicit failure reasons');
    }
  });
}

// 5. Atomic Duplicate-Match Lock Guard
await test('Atomic lock prevents the same order from being matched twice', async () => {
  await ensureInitialized();
  await resetDemoState();
  const baseOrder = {
    customerId: 'cust-a',
    customerName: 'Customer A',
    phone: '9876543210',
    address: 'Block B-204',
    items: [],
    productSubtotalPaise: 5000,
    totalWeightKg: 0.5,
    deliveryOption: 'smart_window',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: '4 PM – 6 PM',
    fallbackPreference: 'manual_confirm',
    orderStatus: 'Searching for Compatible Order',
    matchingStatus: 'searching',
    deliveryFeePaise: 3000,
    handlingFeePaise: 900,
    smallCartFeePaise: 3000,
    finalAmountPaise: 11900,
    normalFinalAmountPaise: 11900,
    isLockedForMatch: false,
  };
  await createOrder({ ...baseOrder, orderId: 'TEST-LOCK-A' });
  await createOrder({ ...baseOrder, orderId: 'TEST-LOCK-B', customerId: 'cust-b' });
  await createOrder({ ...baseOrder, orderId: 'TEST-LOCK-C', customerId: 'cust-c' });

  const firstLock = await acquireMatchLock('TEST-LOCK-A', 'TEST-LOCK-B');
  const duplicateLock = await acquireMatchLock('TEST-LOCK-A', 'TEST-LOCK-C');
  assert.equal(firstLock, true, 'First lock should succeed');
  assert.equal(duplicateLock, false, 'Duplicate lock on already-locked order MUST fail');
  await resetDemoState();
});

console.log(`\nAll ${passed} tests passed!\n`);
