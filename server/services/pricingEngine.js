import { PRICING } from '../config/constants.js';

/**
 * Pure dynamic pricing engine for Smart Delivery Window.
 * ALL internal arithmetic runs strictly in INTEGER PAISE to avoid floating-point errors.
 *
 * Rules (illustrative prototype tariffs, NOT official Swiggy pricing):
 *  - Normal individual delivery fee: ₹30 (3000 paise)
 *  - Handling fee: ₹9 per customer (900 paise)
 *  - Small-cart fee: ₹30 (3000 paise) when individual subtotal < ₹99 (9900 paise)
 *  - Threshold 1 (₹99 <= combined < ₹149): Eligible! On match -> ₹15 shared delivery (₹7.50 each), small-cart waived, ₹9 handling each.
 *  - Threshold 2 (combined >= ₹149): Eligible! On match -> ₹0 free delivery, small-cart waived, ₹9 handling each.
 *  - Below ₹99: Ineligible! Normal individual charges apply.
 */

export function toPaise(rupeesOrPaise, isAlreadyPaise = false) {
  if (isAlreadyPaise) {
    return Math.round(Number(rupeesOrPaise) || 0);
  }
  return Math.round((Number(rupeesOrPaise) || 0) * 100);
}

export function paiseToRupees(paise) {
  return Number((Math.round(paise) / 100).toFixed(2));
}

/**
 * Calculates normal (unmatched / individual) bill for a single order.
 * @param {number} subtotalPaise - Product subtotal only, in integer paise.
 */
export function calculateIndividualNormalBill(subtotalPaise) {
  const safeSubtotalPaise = Math.max(0, Math.round(Number(subtotalPaise) || 0));
  const deliveryFeePaise = safeSubtotalPaise > 0 ? PRICING.NORMAL_DELIVERY_FEE_PAISE : 0;
  const handlingFeePaise = safeSubtotalPaise > 0 ? PRICING.HANDLING_FEE_PAISE : 0;
  const smallCartFeePaise =
    safeSubtotalPaise > 0 && safeSubtotalPaise < PRICING.THRESHOLD_MATCH_PAISE
      ? PRICING.SMALL_CART_FEE_PAISE
      : 0;
  const finalAmountPaise = safeSubtotalPaise + deliveryFeePaise + handlingFeePaise + smallCartFeePaise;

  return {
    productSubtotalPaise: safeSubtotalPaise,
    deliveryFeePaise,
    handlingFeePaise,
    smallCartFeePaise,
    discountPaise: 0,
    finalAmountPaise,
    productSubtotal: paiseToRupees(safeSubtotalPaise),
    deliveryFee: paiseToRupees(deliveryFeePaise),
    handlingFee: paiseToRupees(handlingFeePaise),
    smallCartFee: paiseToRupees(smallCartFeePaise),
    discount: 0,
    finalAmount: paiseToRupees(finalAmountPaise),
  };
}

/**
 * Calculates complete dual-order pricing comparison & eligibility breakdown.
 * Accepts product subtotals ONLY (never final bills) per Section 12.
 *
 * @param {object} params
 * @param {number} params.subtotalAPaise - Customer A product subtotal in integer paise.
 * @param {number} params.subtotalBPaise - Customer B product subtotal in integer paise.
 * @param {boolean} [params.matchSucceeded=false] - Whether all 6 matching conditions passed.
 */
export function calculateSmartWindowPricing({ subtotalAPaise, subtotalBPaise, matchSucceeded = false }) {
  const safeA = Math.max(0, Math.round(Number(subtotalAPaise) || 0));
  const safeB = Math.max(0, Math.round(Number(subtotalBPaise) || 0));
  const combinedProductValuePaise = safeA + safeB;

  const matchingEligible = combinedProductValuePaise >= PRICING.THRESHOLD_MATCH_PAISE;
  const freeDeliveryEligible = combinedProductValuePaise >= PRICING.THRESHOLD_FREE_DELIVERY_PAISE;

  const amountToMatchPaise = Math.max(0, PRICING.THRESHOLD_MATCH_PAISE - combinedProductValuePaise);
  const amountToFreeDeliveryPaise = Math.max(0, PRICING.THRESHOLD_FREE_DELIVERY_PAISE - combinedProductValuePaise);

  const normalA = calculateIndividualNormalBill(safeA);
  const normalB = calculateIndividualNormalBill(safeB);
  const normalCombinedPaise = normalA.finalAmountPaise + normalB.finalAmountPaise;
  const normalCombinedDeliveryCostPaise = normalA.deliveryFeePaise + normalB.deliveryFeePaise + normalA.smallCartFeePaise + normalB.smallCartFeePaise;

  // Determine theoretical tier based solely on product subtotals
  let eligibleTier = 'normal';
  let potentialSharedDeliveryFeePaise = PRICING.NORMAL_DELIVERY_FEE_PAISE * 2;
  if (freeDeliveryEligible) {
    eligibleTier = 'free_delivery';
    potentialSharedDeliveryFeePaise = 0;
  } else if (matchingEligible) {
    eligibleTier = 'shared_15';
    potentialSharedDeliveryFeePaise = PRICING.SHARED_DELIVERY_FEE_PAISE;
  }

  // Applied tier depends on match succeeding
  const isMatchedDiscountApplied = Boolean(matchSucceeded && matchingEligible);
  const appliedTier = isMatchedDiscountApplied ? eligibleTier : 'normal';

  let revisedDeliveryFeeAPaise = normalA.deliveryFeePaise;
  let revisedDeliveryFeeBPaise = normalB.deliveryFeePaise;
  let revisedSmallCartFeeAPaise = normalA.smallCartFeePaise;
  let revisedSmallCartFeeBPaise = normalB.smallCartFeePaise;
  let sharedDeliveryFeePaise = normalA.deliveryFeePaise + normalB.deliveryFeePaise;

  if (isMatchedDiscountApplied) {
    revisedSmallCartFeeAPaise = 0;
    revisedSmallCartFeeBPaise = 0;

    if (appliedTier === 'free_delivery') {
      sharedDeliveryFeePaise = 0;
      revisedDeliveryFeeAPaise = 0;
      revisedDeliveryFeeBPaise = 0;
    } else if (appliedTier === 'shared_15') {
      sharedDeliveryFeePaise = PRICING.SHARED_DELIVERY_FEE_PAISE; // 1500 paise (₹15)
      // Split evenly: 750 paise (₹7.50) each
      revisedDeliveryFeeAPaise = Math.floor(sharedDeliveryFeePaise / 2);
      revisedDeliveryFeeBPaise = sharedDeliveryFeePaise - revisedDeliveryFeeAPaise;
    }
  }

  const handlingFeeAPaise = safeA > 0 ? PRICING.HANDLING_FEE_PAISE : 0;
  const handlingFeeBPaise = safeB > 0 ? PRICING.HANDLING_FEE_PAISE : 0;

  const revisedFinalAPaise = safeA + revisedDeliveryFeeAPaise + handlingFeeAPaise + revisedSmallCartFeeAPaise;
  const revisedFinalBPaise = safeB + revisedDeliveryFeeBPaise + handlingFeeBPaise + revisedSmallCartFeeBPaise;
  const revisedCombinedPaise = revisedFinalAPaise + revisedFinalBPaise;

  const savingsAPaise = Math.max(0, normalA.finalAmountPaise - revisedFinalAPaise);
  const savingsBPaise = Math.max(0, normalB.finalAmountPaise - revisedFinalBPaise);
  const totalSavingsPaise = Math.max(0, normalCombinedPaise - revisedCombinedPaise);
  const percentageSavings =
    normalCombinedPaise > 0
      ? Number(((totalSavingsPaise / normalCombinedPaise) * 100).toFixed(2))
      : 0;

  const appliedCombinedDeliveryCostPaise =
    revisedDeliveryFeeAPaise + revisedDeliveryFeeBPaise + revisedSmallCartFeeAPaise + revisedSmallCartFeeBPaise;

  // Potential savings even before match is confirmed (used for checkout previews)
  const potentialPerCustomerDeliveryPaise = freeDeliveryEligible
    ? 0
    : matchingEligible
      ? Math.floor(PRICING.SHARED_DELIVERY_FEE_PAISE / 2)
      : PRICING.NORMAL_DELIVERY_FEE_PAISE;

  const potentialFinalAPaise = matchingEligible
    ? safeA + potentialPerCustomerDeliveryPaise + handlingFeeAPaise
    : normalA.finalAmountPaise;
  const potentialFinalBPaise = matchingEligible
    ? safeB + (potentialSharedDeliveryFeePaise - potentialPerCustomerDeliveryPaise) + handlingFeeBPaise
    : normalB.finalAmountPaise;
  const potentialTotalSavingsPaise = Math.max(
    0,
    normalCombinedPaise - (potentialFinalAPaise + potentialFinalBPaise)
  );

  return {
    thresholds: {
      matchThresholdPaise: PRICING.THRESHOLD_MATCH_PAISE,
      freeDeliveryThresholdPaise: PRICING.THRESHOLD_FREE_DELIVERY_PAISE,
      matchThreshold: paiseToRupees(PRICING.THRESHOLD_MATCH_PAISE),
      freeDeliveryThreshold: paiseToRupees(PRICING.THRESHOLD_FREE_DELIVERY_PAISE),
    },
    customerASubtotalPaise: safeA,
    customerBSubtotalPaise: safeB,
    combinedProductValuePaise,
    customerASubtotal: paiseToRupees(safeA),
    customerBSubtotal: paiseToRupees(safeB),
    combinedProductValue: paiseToRupees(combinedProductValuePaise),

    matchingEligible,
    freeDeliveryEligible,
    eligibleTier,
    appliedTier,
    matchSucceeded: isMatchedDiscountApplied,

    amountToMatchPaise,
    amountToFreeDeliveryPaise,
    amountToMatch: paiseToRupees(amountToMatchPaise),
    amountToFreeDelivery: paiseToRupees(amountToFreeDeliveryPaise),

    sharedDeliveryFeePaise,
    sharedDeliveryFee: paiseToRupees(sharedDeliveryFeePaise),
    handlingFeePerCustomerPaise: PRICING.HANDLING_FEE_PAISE,
    handlingFeePerCustomer: paiseToRupees(PRICING.HANDLING_FEE_PAISE),

    originalBills: {
      customerA: normalA,
      customerB: normalB,
      combinedPaise: normalCombinedPaise,
      combined: paiseToRupees(normalCombinedPaise),
      combinedDeliveryAndSmallCartPaise: normalCombinedDeliveryCostPaise,
      combinedDeliveryAndSmallCart: paiseToRupees(normalCombinedDeliveryCostPaise),
    },

    revisedBills: {
      customerA: {
        productSubtotalPaise: safeA,
        deliveryFeePaise: revisedDeliveryFeeAPaise,
        handlingFeePaise: handlingFeeAPaise,
        smallCartFeePaise: revisedSmallCartFeeAPaise,
        discountPaise: savingsAPaise,
        finalAmountPaise: revisedFinalAPaise,
        productSubtotal: paiseToRupees(safeA),
        deliveryFee: paiseToRupees(revisedDeliveryFeeAPaise),
        handlingFee: paiseToRupees(handlingFeeAPaise),
        smallCartFee: paiseToRupees(revisedSmallCartFeeAPaise),
        discount: paiseToRupees(savingsAPaise),
        finalAmount: paiseToRupees(revisedFinalAPaise),
      },
      customerB: {
        productSubtotalPaise: safeB,
        deliveryFeePaise: revisedDeliveryFeeBPaise,
        handlingFeePaise: handlingFeeBPaise,
        smallCartFeePaise: revisedSmallCartFeeBPaise,
        discountPaise: savingsBPaise,
        finalAmountPaise: revisedFinalBPaise,
        productSubtotal: paiseToRupees(safeB),
        deliveryFee: paiseToRupees(revisedDeliveryFeeBPaise),
        handlingFee: paiseToRupees(handlingFeeBPaise),
        smallCartFee: paiseToRupees(revisedSmallCartFeeBPaise),
        discount: paiseToRupees(savingsBPaise),
        finalAmount: paiseToRupees(revisedFinalBPaise),
      },
      combinedPaise: revisedCombinedPaise,
      combined: paiseToRupees(revisedCombinedPaise),
      combinedDeliveryAndSmallCartPaise: appliedCombinedDeliveryCostPaise,
      combinedDeliveryAndSmallCart: paiseToRupees(appliedCombinedDeliveryCostPaise),
    },

    savings: {
      customerAPaise: savingsAPaise,
      customerBPaise: savingsBPaise,
      totalSavingsPaise,
      customerA: paiseToRupees(savingsAPaise),
      customerB: paiseToRupees(savingsBPaise),
      totalSavings: paiseToRupees(totalSavingsPaise),
      percentageSavings,
      potentialTotalSavingsPaise,
      potentialTotalSavings: paiseToRupees(potentialTotalSavingsPaise),
      potentialSavingsAPaise: Math.max(0, normalA.finalAmountPaise - potentialFinalAPaise),
      potentialSavingsBPaise: Math.max(0, normalB.finalAmountPaise - potentialFinalBPaise),
      potentialSavingsA: paiseToRupees(Math.max(0, normalA.finalAmountPaise - potentialFinalAPaise)),
      potentialSavingsB: paiseToRupees(Math.max(0, normalB.finalAmountPaise - potentialFinalBPaise)),
    },

    disclaimer: 'Illustrative prototype charges for the innovation challenge, not official Swiggy tariffs.',
  };
}
