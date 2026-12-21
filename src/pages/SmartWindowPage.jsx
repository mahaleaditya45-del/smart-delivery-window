import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  ArrowRight,
  Calculator,
  Route,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useApp } from '../context/AppContext.jsx';
import { formatINRFromPaise } from '../utils/format.js';

export default function SmartWindowPage() {
  const { pendingPool, refreshAll } = useApp();
  const [subtotalA, setSubtotalA] = useState(45);
  const [subtotalB, setSubtotalB] = useState(54);
  const [calc, setCalc] = useState(null);

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    let active = true;
    api
      .calculatePricing({
        subtotalA: Number(subtotalA) || 0,
        subtotalB: Number(subtotalB) || 0,
        matchSucceeded: true,
      })
      .then((r) => {
        if (active) setCalc(r.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [subtotalA, subtotalB]);

  return (
    <div className="space-y-8">
      {/* Intro Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 text-white p-6 sm:p-10">
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
            <Clock className="h-3.5 w-3.5" /> How It Works
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Smart Delivery Window
          </h1>
          <p className="text-sm sm:text-base text-brand-50 leading-relaxed">
            Small-value quick-commerce orders incur high per-order delivery costs when dispatched individually. By voluntarily choosing a flexible 2-hour delivery window, two compatible orders share one rider route — keeping separate sealed bags and private bills while cutting delivery costs dramatically.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/checkout"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-50 transition"
            >
              Try in Checkout <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition"
            >
              Open Matching Simulator
            </Link>
          </div>
        </div>
      </section>

      {/* Two-Threshold Pricing Table */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Two-Threshold Dynamic Pricing Model</h2>
          <p className="text-xs text-slate-500">
            Eligibility is evaluated strictly on <strong>combined product subtotals</strong> (never final bills). Illustrative prototype tariffs only.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-5 border-slate-200 space-y-2">
            <span className="badge bg-slate-100 text-slate-700">Below ₹99</span>
            <h3 className="text-lg font-bold text-slate-900">Not Eligible</h3>
            <ul className="space-y-1.5 text-xs text-slate-600 pt-1">
              <li>• Normal delivery fee: <strong>₹30</strong> per customer</li>
              <li>• Small-cart fee: <strong>₹30</strong> (if individual subtotal &lt; ₹99)</li>
              <li>• Handling fee: <strong>₹9</strong> per customer</li>
              <li>• Example: ₹40 + ₹50 = ₹90 → ₹228 combined</li>
            </ul>
          </div>

          <div className="card p-5 border-brand-300 bg-brand-50/50 space-y-2">
            <span className="badge bg-brand-500 text-white">Threshold 1 • ₹99 – ₹148.99</span>
            <h3 className="text-lg font-bold text-slate-900">₹15 Shared Delivery</h3>
            <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
              <li>• Shared delivery fee: <strong>₹7.50 each</strong> (₹15 total)</li>
              <li>• Small-cart fee: <strong>₹0 (WAIVED)</strong> for both</li>
              <li>• Handling fee: <strong>₹9</strong> per customer</li>
              <li>• Example: ₹45 + ₹54 = ₹99 → <strong>Save ₹105!</strong></li>
            </ul>
          </div>

          <div className="card p-5 border-emerald-300 bg-emerald-50/50 space-y-2">
            <span className="badge bg-emerald-600 text-white">Threshold 2 • ₹149+</span>
            <h3 className="text-lg font-bold text-slate-900">FREE Delivery</h3>
            <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
              <li>• Delivery fee: <strong>₹0 (FREE)</strong> for both</li>
              <li>• Small-cart fee: <strong>₹0 (WAIVED)</strong> for both</li>
              <li>• Handling fee: <strong>₹9</strong> per customer</li>
              <li>• Example: ₹100 + ₹60 = ₹160 → <strong>Save ₹90!</strong></li>
            </ul>
          </div>
        </div>
      </section>

      {/* Live Interactive Pricing Calculator */}
      <section className="card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Live Pricing Engine Calculator</h2>
              <p className="text-xs text-slate-500">Powered directly by <code>POST /api/pricing/calculate</code> (integer paise math)</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { setSubtotalA(45); setSubtotalB(54); }}
              className="btn-soft text-xs py-1.5 px-3"
            >
              Ex 1: ₹45 + ₹54
            </button>
            <button
              onClick={() => { setSubtotalA(100); setSubtotalB(60); }}
              className="btn-soft text-xs py-1.5 px-3"
            >
              Ex 2: ₹100 + ₹60
            </button>
            <button
              onClick={() => { setSubtotalA(40); setSubtotalB(50); }}
              className="btn-soft text-xs py-1.5 px-3"
            >
              Ex 3: ₹40 + ₹50
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
              <span>Customer A Product Subtotal</span>
              <span className="text-brand-600">₹{subtotalA}</span>
            </div>
            <input
              type="range"
              min="10"
              max="250"
              value={subtotalA}
              onChange={(e) => setSubtotalA(Number(e.target.value))}
              className="w-full accent-brand-500"
            />
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
              <span>Customer B Product Subtotal</span>
              <span className="text-teal-600">₹{subtotalB}</span>
            </div>
            <input
              type="range"
              min="10"
              max="250"
              value={subtotalB}
              onChange={(e) => setSubtotalB(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
          </div>
        </div>

        {calc && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
              <div className="font-bold text-slate-700">Normal Individual Bills</div>
              <div className="flex justify-between">
                <span>Customer A</span>
                <span className="font-semibold">{formatINRFromPaise(calc.originalBills.customerA.finalAmountPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span>Customer B</span>
                <span className="font-semibold">{formatINRFromPaise(calc.originalBills.customerB.finalAmountPaise)}</span>
              </div>
              <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                <span>Original Combined</span>
                <span>{formatINRFromPaise(calc.originalBills.combinedPaise)}</span>
              </div>
            </div>

            <div className={`rounded-xl border p-4 space-y-1.5 text-xs ${
              calc.matchingEligible ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
            }`}>
              <div className="font-bold text-slate-800">
                {calc.appliedTier === 'free_delivery'
                  ? 'Matched — Free Delivery'
                  : calc.appliedTier === 'shared_15'
                    ? 'Matched — ₹15 Shared Delivery'
                    : 'Not Eligible (< ₹99)'}
              </div>
              <div className="flex justify-between">
                <span>Customer A (incl. ₹9 handling)</span>
                <span className="font-bold">{formatINRFromPaise(calc.revisedBills.customerA.finalAmountPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span>Customer B (incl. ₹9 handling)</span>
                <span className="font-bold">{formatINRFromPaise(calc.revisedBills.customerB.finalAmountPaise)}</span>
              </div>
              <div className="pt-1.5 border-t border-emerald-200 flex justify-between font-bold text-slate-900">
                <span>Final Combined</span>
                <span>{formatINRFromPaise(calc.revisedBills.combinedPaise)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-slate-900 text-white p-4 flex flex-col justify-center text-center">
              <div className="text-xs text-slate-300">Combined Subtotal: {formatINRFromPaise(calc.combinedProductValuePaise)}</div>
              <div className="mt-1 text-3xl font-extrabold text-emerald-400">
                Save {formatINRFromPaise(calc.savings.totalSavingsPaise)}
              </div>
              <div className="text-xs text-slate-300 mt-1">
                {calc.savings.percentageSavings}% reduction vs normal billing
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 6 Matching Conditions Overview */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">6 Mandatory Matching Conditions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['1. Same Delivery Zone', 'Both orders must be located in the same neighbourhood zone.'],
            ['2. Same Fulfilment Store', 'Single pickup store ensures efficient order packing & dispatch.'],
            ['3. Compatible Delivery Window', 'Customers must select the same flexible 2-hour window slot.'],
            ['4. Combined Product Value ≥ ₹99', 'Calculated purely from product subtotals before fees.'],
            ['5. Rider Capacity Available', 'Assigned rider must have free batch slots & weight capacity.'],
            ['6. Feasible Shared Route', 'Combined detour must stay within prototype SLA constraints.'],
          ].map(([title, desc]) => (
            <div key={title} className="card p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">{title}</h3>
                <p className="mt-0.5 text-xs text-slate-600">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Live Anonymized Waiting Pool */}
      <section className="card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-brand-500" />
            <h2 className="text-base font-bold text-slate-900">
              Current Anonymized Waiting Pool ({pendingPool.length})
            </h2>
          </div>
          <span className="badge bg-slate-100 text-slate-600">
            <ShieldCheck className="h-3 w-3" /> Privacy-Safe View
          </span>
        </div>

        {pendingPool.length === 0 ? (
          <p className="text-xs text-slate-500">
            No orders are currently waiting for a match. Place an order as Customer A with Smart Delivery Window to see it appear here, then switch to Customer B to trigger live matching!
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pendingPool.map((p) => (
              <div key={p.orderId} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span>{p.orderId}</span>
                  <span className="text-brand-700">{formatINRFromPaise(p.productSubtotalPaise)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Route className="h-3.5 w-3.5 text-amber-600" />
                  <span>{p.deliveryZone} • {p.fulfilmentStore}</span>
                </div>
                <div className="text-slate-600">Window: <strong>{p.deliveryWindow}</strong></div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
