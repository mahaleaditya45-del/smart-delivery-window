import React from 'react';
import { Sparkles, CheckCircle2, Clock, Truck, Info } from 'lucide-react';
import { formatINRFromPaise } from '../utils/format.js';

/**
 * Live Smart Delivery Window Eligibility Progress Indicator.
 * Respects Customer Privacy: never displays another customer's products or private contact info.
 * Shows anonymized waiting order value & combined threshold progress (₹99 & ₹149).
 */
export default function EligibilityBanner({ cart, compact = false }) {
  if (!cart) return null;

  const ownPaise = cart.subtotalPaise || 0;
  const pool = cart.poolSummary || {};
  const partnerPaise = pool.hasWaitingCompatibleOrder ? pool.waitingOrderValuePaise || 0 : 0;
  const combinedPaise = ownPaise + partnerPaise;

  const THRESHOLD_1 = 9900; // ₹99
  const THRESHOLD_2 = 14900; // ₹149
  const progressPct = Math.min(100, Math.round((combinedPaise / THRESHOLD_2) * 100));
  const matchMarkerPct = Math.round((THRESHOLD_1 / THRESHOLD_2) * 100); // ~66%

  const isFree = combinedPaise >= THRESHOLD_2;
  const isMatchEligible = combinedPaise >= THRESHOLD_1 && !isFree;
  const needForMatch = Math.max(0, THRESHOLD_1 - combinedPaise);
  const needForFree = Math.max(0, THRESHOLD_2 - combinedPaise);

  const preview = cart.eligibilityPreview;
  const potentialSave = preview?.savings?.potentialTotalSavingsPaise || 0;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition ${
        isFree
          ? 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/60'
          : isMatchEligible
            ? 'border-brand-200 bg-gradient-to-br from-brand-50 to-amber-50/60'
            : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              isFree
                ? 'bg-emerald-600 text-white'
                : isMatchEligible
                  ? 'bg-brand-500 text-white'
                  : 'bg-slate-900 text-white'
            }`}
          >
            {isFree ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : isMatchEligible ? (
              <Truck className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Smart Delivery Window Eligibility
            </h3>
            <p className="text-xs text-slate-600">
              {isFree
                ? 'Free delivery unlocked when matched!'
                : isMatchEligible
                  ? 'Matching eligible! ₹15 shared delivery (₹7.50 each) on match.'
                  : `Add ${formatINRFromPaise(needForMatch)} more combined product value to qualify.`}
            </p>
          </div>
        </div>

        <span
          className={`badge ${
            isFree
              ? 'bg-emerald-100 text-emerald-800'
              : isMatchEligible
                ? 'bg-brand-100 text-brand-800'
                : 'bg-slate-100 text-slate-700'
          }`}
        >
          {isFree ? 'FREE Delivery Tier' : isMatchEligible ? '₹15 Shared Tier' : 'Below ₹99'}
        </span>
      </div>

      {/* Breakdown Metrics */}
      <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-xl bg-white/90 border border-slate-200/70 p-2.5">
          <div className="text-[11px] font-medium text-slate-500">Your Basket</div>
          <div className="mt-0.5 text-sm sm:text-base font-bold text-slate-900">
            {formatINRFromPaise(ownPaise)}
          </div>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/70 p-2.5">
          <div className="text-[11px] font-medium text-slate-500">
            {pool.hasWaitingCompatibleOrder ? 'Matched Pool Order' : 'Waiting Pool'}
          </div>
          <div className="mt-0.5 text-sm sm:text-base font-bold text-slate-900">
            {pool.hasWaitingCompatibleOrder ? formatINRFromPaise(partnerPaise) : '₹0'}
          </div>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/70 p-2.5">
          <div className="text-[11px] font-medium text-slate-500">Combined Value</div>
          <div
            className={`mt-0.5 text-sm sm:text-base font-bold ${
              isFree ? 'text-emerald-700' : isMatchEligible ? 'text-brand-600' : 'text-slate-900'
            }`}
          >
            {formatINRFromPaise(combinedPaise)}
          </div>
        </div>
      </div>

      {/* Threshold Progress Bar */}
      <div className="mt-4">
        <div className="relative h-3 w-full rounded-full bg-slate-200/80 overflow-visible">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isFree
                ? 'bg-gradient-to-r from-brand-500 to-emerald-500'
                : isMatchEligible
                  ? 'bg-gradient-to-r from-amber-400 to-brand-500'
                  : 'bg-slate-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
          {/* ₹99 Marker */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-5 w-0.5 bg-slate-700"
            style={{ left: `${matchMarkerPct}%` }}
            title="₹99 matching threshold"
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
          <span>₹0</span>
          <span className="text-brand-700" style={{ marginLeft: '18%' }}>
            ₹99 Match ({isMatchEligible || isFree ? 'Reached ✓' : `${formatINRFromPaise(needForMatch)} left`})
          </span>
          <span className="text-emerald-700">
            ₹149 Free ({isFree ? 'Unlocked ✓' : `${formatINRFromPaise(needForFree)} left`})
          </span>
        </div>
      </div>

      {!compact && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 border border-slate-200/60 px-3 py-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            {pool.hasWaitingCompatibleOrder ? (
              <>
                <Clock className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                <span>
                  A compatible order is waiting in <strong>{pool.waitingOrderZone}</strong> • <strong>{pool.waitingOrderStore}</strong> ({pool.waitingWindow}).
                </span>
              </>
            ) : (
              <>
                <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>
                  No waiting partner order yet — place your order first, then switch to the other demo customer to match!
                </span>
              </>
            )}
          </div>
          {potentialSave > 0 && pool.hasWaitingCompatibleOrder && (
            <span className="font-bold text-emerald-700">
              Combined savings potential: {formatINRFromPaise(potentialSave)}
            </span>
          )}
        </div>
      )}

      {!compact && (
        <p className="mt-2 text-[11px] text-slate-500">
          Privacy note: Other customers’ items, bills, and contact details are never shown. Thresholds use product subtotals only.
        </p>
      )}
    </div>
  );
}
