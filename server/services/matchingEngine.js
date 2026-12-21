import { PRICING, RIDER_DEFAULTS, paiseToRupees, formatINR } from '../config/constants.js';
import { calculateSmartWindowPricing } from './pricingEngine.js';

/**
 * 6-condition Order Matching Engine for Smart Delivery Window.
 * Matches exactly TWO compatible orders into a shared delivery route.
 *
 * Mandatory conditions:
 *  1. Same delivery zone
 *  2. Same fulfilment store
 *  3. Compatible delivery windows
 *  4. Combined product value >= ₹99 (9900 paise)
 *  5. Rider capacity sufficient for both orders
 *  6. Route feasibility & delivery-window constraints satisfied
 */
export function evaluateOrderMatch(orderA, orderB, options = {}) {
  const {
    riderCapacityAvailable = true,
    maxRiderWeightKg = RIDER_DEFAULTS.MAX_CAPACITY_WEIGHT_KG,
    routeFeasible = true,
    estimatedDetourKm = RIDER_DEFAULTS.ESTIMATED_DETOUR_KM_SAME_ZONE,
  } = options;

  const subtotalAPaise = Math.round(Number(orderA.productSubtotalPaise) || 0);
  const subtotalBPaise = Math.round(Number(orderB.productSubtotalPaise) || 0);
  const combinedProductValuePaise = subtotalAPaise + subtotalBPaise;

  const weightA = Number(orderA.totalWeightKg ?? 0.6);
  const weightB = Number(orderB.totalWeightKg ?? 0.6);
  const combinedWeightKg = Number((weightA + weightB).toFixed(2));

  // Condition 1: Same delivery zone
  const sameZone =
    Boolean(orderA.deliveryZone && orderB.deliveryZone) &&
    orderA.deliveryZone.trim().toLowerCase() === orderB.deliveryZone.trim().toLowerCase();

  // Condition 2: Same fulfilment store
  const sameStore =
    Boolean(orderA.fulfilmentStore && orderB.fulfilmentStore) &&
    orderA.fulfilmentStore.trim().toLowerCase() === orderB.fulfilmentStore.trim().toLowerCase();

  // Condition 3: Compatible delivery windows
  const compatibleWindow =
    Boolean(orderA.deliveryWindow && orderB.deliveryWindow) &&
    orderA.deliveryWindow.trim().toLowerCase() === orderB.deliveryWindow.trim().toLowerCase();

  // Condition 4: Combined product value >= ₹99 (9900 paise)
  const valueEligible = combinedProductValuePaise >= PRICING.THRESHOLD_MATCH_PAISE;

  // Condition 5: Rider capacity
  const hasCapacityFlag = Boolean(riderCapacityAvailable);
  const withinWeight = combinedWeightKg <= maxRiderWeightKg;
  const riderCapacityOk = hasCapacityFlag && withinWeight;

  // Condition 6: Route feasibility
  const detourOk = Number(estimatedDetourKm) <= RIDER_DEFAULTS.MAX_ROUTE_DETOUR_KM;
  const routeFeasibilityOk = Boolean(routeFeasible) && sameZone && detourOk;

  const conditions = [
    {
      key: 'same_zone',
      label: 'Same Delivery Zone',
      passed: sameZone,
      expected: orderA.deliveryZone || 'Matching zone',
      actual: `${orderA.deliveryZone || '—'} & ${orderB.deliveryZone || '—'}`,
      detail: sameZone
        ? `Both orders fall inside ${orderA.deliveryZone}.`
        : `Zone mismatch: ${orderA.deliveryZone} vs ${orderB.deliveryZone}. Orders must be in the same delivery zone.`,
    },
    {
      key: 'same_store',
      label: 'Same Fulfilment Store',
      passed: sameStore,
      expected: orderA.fulfilmentStore || 'Matching store',
      actual: `${orderA.fulfilmentStore || '—'} & ${orderB.fulfilmentStore || '—'}`,
      detail: sameStore
        ? `Both orders are packed at ${orderA.fulfilmentStore} for a single pickup.`
        : `Store mismatch: ${orderA.fulfilmentStore} vs ${orderB.fulfilmentStore}. Rider cannot merge separate store pickups in this prototype.`,
    },
    {
      key: 'compatible_window',
      label: 'Compatible Delivery Windows',
      passed: compatibleWindow,
      expected: orderA.deliveryWindow || 'Matching window',
      actual: `${orderA.deliveryWindow || '—'} & ${orderB.deliveryWindow || '—'}`,
      detail: compatibleWindow
        ? `Both customers selected the ${orderA.deliveryWindow} flexible window.`
        : `Window mismatch: ${orderA.deliveryWindow} vs ${orderB.deliveryWindow}. Flexible windows must overlap.`,
    },
    {
      key: 'combined_value',
      label: 'Combined Product Value (≥ ₹99)',
      passed: valueEligible,
      expected: '≥ ₹99',
      actual: `${formatINR(combinedProductValuePaise)} (${formatINR(subtotalAPaise)} + ${formatINR(subtotalBPaise)})`,
      detail: valueEligible
        ? combinedProductValuePaise >= PRICING.THRESHOLD_FREE_DELIVERY_PAISE
          ? `Combined subtotal ${formatINR(combinedProductValuePaise)} qualifies for Threshold 2 (Free Delivery at ≥ ₹149).`
          : `Combined subtotal ${formatINR(combinedProductValuePaise)} qualifies for Threshold 1 (₹15 Shared Delivery at ≥ ₹99).`
        : `Combined subtotal ${formatINR(combinedProductValuePaise)} is below ₹99. Add ${formatINR(PRICING.THRESHOLD_MATCH_PAISE - combinedProductValuePaise)} more in product value to qualify.`,
    },
    {
      key: 'rider_capacity',
      label: 'Rider Capacity Available',
      passed: riderCapacityOk,
      expected: `Available & ≤ ${maxRiderWeightKg} kg`,
      actual: !hasCapacityFlag
        ? 'No rider slot available'
        : `${combinedWeightKg} kg combined (${RIDER_DEFAULTS.MAX_CAPACITY_ORDERS}-order batch)`,
      detail: riderCapacityOk
        ? `Assigned rider can carry both sealed packages (${combinedWeightKg} kg total).`
        : !hasCapacityFlag
          ? 'All nearby riders are currently at maximum capacity for this delivery window.'
          : `Combined load (${combinedWeightKg} kg) exceeds rider capacity limit (${maxRiderWeightKg} kg).`,
    },
    {
      key: 'route_feasibility',
      label: 'Route Feasibility & Window Constraints',
      passed: routeFeasibilityOk,
      expected: `Feasible route (detour ≤ ${RIDER_DEFAULTS.MAX_ROUTE_DETOUR_KM} km)`,
      actual: routeFeasible
        ? `${sameZone ? `${estimatedDetourKm} km est. detour` : 'Cross-zone route invalid'}`
        : 'Route constraint exceeded',
      detail: routeFeasibilityOk
        ? `Single pickup → Drop 1 → Drop 2 adds only ~${estimatedDetourKm} km detour within ${orderA.deliveryWindow}.`
        : !routeFeasible
          ? 'Combined delivery route exceeds the prototype SLA/detour constraint for this window.'
          : !sameZone
            ? 'Route feasibility failed because orders span different delivery zones.'
            : `Estimated detour (${estimatedDetourKm} km) exceeds the ${RIDER_DEFAULTS.MAX_ROUTE_DETOUR_KM} km threshold.`,
    },
  ];

  const failedConditions = conditions.filter((c) => !c.passed);
  const matched = failedConditions.length === 0;

  const pricing = calculateSmartWindowPricing({
    subtotalAPaise,
    subtotalBPaise,
    matchSucceeded: matched,
  });

  const explanation = matched
    ? pricing.appliedTier === 'free_delivery'
      ? `Match confirmed! Combined product value is ${formatINR(combinedProductValuePaise)} (≥ ₹149). Both orders share one delivery route from ${orderA.fulfilmentStore} during ${orderA.deliveryWindow} with FREE delivery and small-cart fees waived.`
      : `Match confirmed! Combined product value is ${formatINR(combinedProductValuePaise)} (₹99–₹148.99). Both orders share one delivery route from ${orderA.fulfilmentStore} during ${orderA.deliveryWindow} for a ₹15 shared delivery fee (₹7.50 each) with small-cart fees waived.`
    : `Match rejected: ${failedConditions.map((c) => c.label).join(', ')}. ${failedConditions[0].detail}`;

  const routeSummary = matched
    ? `${orderA.fulfilmentStore} → ${orderA.deliveryZone} (Stop 1: Order ${orderA.orderId || 'A'} • Stop 2: Order ${orderB.orderId || 'B'}) • ~${estimatedDetourKm} km combined detour`
    : 'No shared route created — orders remain independent.';

  return {
    matched,
    conditions,
    passedCount: conditions.filter((c) => c.passed).length,
    totalConditions: conditions.length,
    failedReasons: failedConditions.map((c) => ({ key: c.key, label: c.label, detail: c.detail })),
    primaryFailureReason: failedConditions[0]?.detail || null,
    combinedProductValuePaise,
    combinedProductValue: paiseToRupees(combinedProductValuePaise),
    appliedPricingTier: pricing.appliedTier,
    pricing,
    routeSummary,
    explanation,
  };
}
