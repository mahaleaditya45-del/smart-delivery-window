import { listAllOrders, listMatches } from '../services/dataStore.js';
import { paiseToRupees } from '../config/constants.js';

export async function getDashboardAnalytics(_req, res) {
  const [orders, matches] = await Promise.all([listAllOrders(), listMatches()]);

  const activeOrders = orders.filter((o) => o.matchingStatus !== 'cancelled');
  const matchedOrders = activeOrders.filter((o) => o.matchingStatus === 'matched');
  const unmatchedOrders = activeOrders.filter((o) => o.matchingStatus !== 'matched');
  const smartWindowOrders = activeOrders.filter((o) => o.deliveryOption === 'smart_window');
  const searchingOrders = activeOrders.filter((o) => o.matchingStatus === 'searching');

  const freeDeliveryOrders = matchedOrders.filter((o) => o.pricingTier === 'free_delivery');
  const sharedDeliveryOrders = matchedOrders.filter((o) => o.pricingTier === 'shared_15');

  const totalCombinedProductValuePaise = activeOrders.reduce(
    (sum, o) => sum + (o.productSubtotalPaise || 0),
    0
  );

  // Delivery + small-cart cost before matching vs after matching
  const deliveryCostBeforeMatchingPaise = activeOrders.reduce((sum, o) => {
    const normalDelAndSmallCart = Math.max(
      0,
      (o.normalFinalAmountPaise || o.finalAmountPaise) - (o.productSubtotalPaise || 0) - (o.handlingFeePaise || 0)
    );
    return sum + normalDelAndSmallCart;
  }, 0);

  const deliveryCostAfterMatchingPaise = activeOrders.reduce(
    (sum, o) => sum + (o.deliveryFeePaise || 0) + (o.smallCartFeePaise || 0),
    0
  );

  const totalCustomerSavingsPaise = activeOrders.reduce(
    (sum, o) => sum + (o.savingsPaise || 0),
    0
  );

  const matchingSuccessRate =
    smartWindowOrders.length > 0
      ? Number(((matchedOrders.length / smartWindowOrders.length) * 100).toFixed(1))
      : 0;

  const tripsSaved = matches.length; // Every 2-order match eliminates 1 separate rider trip

  // Breakdown by delivery window for charting
  const windowMap = new Map();
  for (const o of activeOrders) {
    const key = o.deliveryWindow || 'Instant (Normal)';
    if (!windowMap.has(key)) {
      windowMap.set(key, {
        window: key,
        orders: 0,
        matched: 0,
        savings: 0,
        beforeCost: 0,
        afterCost: 0,
      });
    }
    const bucket = windowMap.get(key);
    bucket.orders += 1;
    if (o.matchingStatus === 'matched') bucket.matched += 1;
    bucket.savings += paiseToRupees(o.savingsPaise || 0);
    const normalDel = Math.max(
      0,
      (o.normalFinalAmountPaise || o.finalAmountPaise) - (o.productSubtotalPaise || 0) - (o.handlingFeePaise || 0)
    );
    bucket.beforeCost += paiseToRupees(normalDel);
    bucket.afterCost += paiseToRupees((o.deliveryFeePaise || 0) + (o.smallCartFeePaise || 0));
  }

  // Round chart sums
  const windowBreakdown = Array.from(windowMap.values()).map((w) => ({
    ...w,
    savings: Number(w.savings.toFixed(2)),
    beforeCost: Number(w.beforeCost.toFixed(2)),
    afterCost: Number(w.afterCost.toFixed(2)),
  }));

  const tierBreakdown = [
    { name: 'Shared Delivery (₹15)', count: sharedDeliveryOrders.length, color: '#f97316' },
    { name: 'Free Delivery (₹0)', count: freeDeliveryOrders.length, color: '#10b981' },
    { name: 'Standard / Unmatched', count: unmatchedOrders.length, color: '#94a3b8' },
  ];

  const recentMatches = matches.slice(0, 8).map((m) => ({
    matchId: m.matchId,
    orderAId: m.orderAId,
    orderBId: m.orderBId,
    deliveryZone: m.deliveryZone,
    fulfilmentStore: m.fulfilmentStore,
    deliveryWindow: m.deliveryWindow,
    combinedProductValue: paiseToRupees(m.combinedProductValuePaise),
    appliedPricingTier: m.appliedPricingTier,
    combinedDeliveryFee: paiseToRupees(m.combinedDeliveryFeePaise),
    totalSavings: paiseToRupees(m.totalSavingsPaise),
    sharedRouteStatus: m.sharedRouteStatus,
    matchedAt: m.matchedAt,
  }));

  res.json({
    success: true,
    data: {
      kpis: {
        totalDemoOrders: activeOrders.length,
        cancelledOrders: orders.length - activeOrders.length,
        successfullyMatchedOrders: matchedOrders.length,
        unmatchedOrders: unmatchedOrders.length,
        searchingOrders: searchingOrders.length,
        totalMatches: matches.length,
        tripsSaved,
        totalCombinedProductValuePaise,
        totalCombinedProductValue: paiseToRupees(totalCombinedProductValuePaise),
        deliveryCostBeforeMatchingPaise,
        deliveryCostBeforeMatching: paiseToRupees(deliveryCostBeforeMatchingPaise),
        deliveryCostAfterMatchingPaise,
        deliveryCostAfterMatching: paiseToRupees(deliveryCostAfterMatchingPaise),
        totalCustomerSavingsPaise,
        totalCustomerSavings: paiseToRupees(totalCustomerSavingsPaise),
        matchingSuccessRate,
        ordersReceivingFreeDelivery: freeDeliveryOrders.length,
        ordersReceivingSharedDelivery: sharedDeliveryOrders.length,
      },
      charts: {
        costComparison: [
          {
            label: 'Before Matching',
            cost: paiseToRupees(deliveryCostBeforeMatchingPaise),
          },
          {
            label: 'After Matching',
            cost: paiseToRupees(deliveryCostAfterMatchingPaise),
          },
          {
            label: 'Customer Savings',
            cost: paiseToRupees(totalCustomerSavingsPaise),
          },
        ],
        tierBreakdown,
        windowBreakdown,
      },
      recentMatches,
    },
  });
}
