import React from 'react';
import { Receipt, TrendingDown } from 'lucide-react';
import { formatINRFromPaise } from '../utils/format.js';

export default function PriceBreakdownCard({
  title = 'Bill Summary',
  productSubtotalPaise = 0,
  deliveryFeePaise = 0,
  handlingFeePaise = 0,
  smallCartFeePaise = 0,
  savingsPaise = 0,
  finalAmountPaise = 0,
  badgeText = null,
}) {
  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-brand-500" />
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        </div>
        {badgeText && (
          <span className="badge bg-brand-50 text-brand-700 border border-brand-200">
            {badgeText}
          </span>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <span>Product Subtotal</span>
          <span className="font-semibold text-slate-900">{formatINRFromPaise(productSubtotalPaise)}</span>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>Delivery Fee</span>
          <span className={`font-semibold ${deliveryFeePaise === 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
            {deliveryFeePaise === 0 ? 'FREE' : formatINRFromPaise(deliveryFeePaise)}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>Handling Fee</span>
          <span className="font-semibold text-slate-900">{formatINRFromPaise(handlingFeePaise)}</span>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>
            Small-Cart Fee{' '}
            <span className="text-[11px] text-slate-400">(&lt; ₹99)</span>
          </span>
          <span className={`font-semibold ${smallCartFeePaise === 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
            {smallCartFeePaise === 0 ? 'WAIVED' : formatINRFromPaise(smallCartFeePaise)}
          </span>
        </div>

        {savingsPaise > 0 && (
          <div className="flex items-center justify-between text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2 border border-emerald-200/70">
            <span className="inline-flex items-center gap-1.5 font-semibold text-xs">
              <TrendingDown className="h-3.5 w-3.5" />
              Smart Window Savings
            </span>
            <span className="font-bold">- {formatINRFromPaise(savingsPaise)}</span>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
        <span className="text-sm font-bold text-slate-900">To Pay</span>
        <span className="text-xl font-extrabold text-slate-900">
          {formatINRFromPaise(finalAmountPaise)}
        </span>
      </div>

      <p className="text-[11px] text-slate-400 leading-snug">
        Illustrative prototype charges, not official Swiggy tariffs.
      </p>
    </div>
  );
}
