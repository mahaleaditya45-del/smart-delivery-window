import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Zap,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  Info,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../services/api.js';
import EligibilityBanner from '../components/EligibilityBanner.jsx';
import PriceBreakdownCard from '../components/PriceBreakdownCard.jsx';
import MatchCheckVisualizer from '../components/MatchCheckVisualizer.jsx';
import { formatINRFromPaise } from '../utils/format.js';

export default function CheckoutPage() {
  const { activeCustomer, activeCustomerId, cart, meta, refreshCart, pushToast } = useApp();
  const navigate = useNavigate();

  const zones = meta?.zones || [];
  const stores = meta?.stores || [];
  const windows = meta?.windows || [];

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    address: '',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryOption: 'smart_window',
    deliveryWindow: '4 PM – 6 PM',
    fallbackPreference: 'manual_confirm',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);

  useEffect(() => {
    if (activeCustomer) {
      setForm((prev) => ({
        ...prev,
        customerName: activeCustomer.name || '',
        phone: activeCustomer.phone || '',
        address: activeCustomer.address || '',
        deliveryZone: activeCustomer.deliveryZone || 'Campus Zone 1',
        fulfilmentStore: activeCustomer.defaultStore || 'Store A',
      }));
    }
    setOrderResult(null);
  }, [activeCustomer]);

  const validate = () => {
    const next = {};
    if (!form.customerName.trim() || form.customerName.trim().length < 2) {
      next.customerName = 'Enter a valid full name.';
    }
    if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      next.phone = 'Enter a valid 10-digit phone number.';
    }
    if (!form.address.trim() || form.address.trim().length < 6) {
      next.address = 'Enter a complete delivery address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await api.placeOrder({
        customerId: activeCustomerId,
        ...form,
        deliveryWindow: form.deliveryOption === 'smart_window' ? form.deliveryWindow : undefined,
      });
      setOrderResult(res.data);
      await refreshCart(activeCustomerId);
      if (res.data?.matching?.matched) {
        pushToast('Orders Matched! Shared route & savings applied.');
      } else if (form.deliveryOption === 'smart_window') {
        pushToast('Order placed! Waiting for a compatible order in your window.', 'info');
      } else {
        pushToast('Normal delivery order placed successfully!');
      }
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Confirmation Screen
  if (orderResult) {
    const { order, matching } = orderResult;
    const isMatched = Boolean(matching?.matched);
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div
          className={`card p-6 sm:p-8 text-center border ${
            isMatched ? 'border-emerald-200 bg-emerald-50/50' : 'border-brand-200 bg-brand-50/40'
          }`}
        >
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              isMatched ? 'bg-emerald-600 text-white' : 'bg-brand-500 text-white'
            }`}
          >
            {isMatched ? <CheckCircle2 className="h-8 w-8" /> : <Clock className="h-8 w-8" />}
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {isMatched
              ? 'Orders Matched on Shared Route!'
              : order.deliveryOption === 'smart_window'
                ? 'Order Placed — Searching for Match'
                : 'Order Confirmed (Normal Delivery)'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Order ID: <strong className="text-slate-900">{order.orderId}</strong> • {order.deliveryZone} • {order.fulfilmentStore}
          </p>
          {isMatched && matching.matchId && (
            <p className="mt-1 text-xs font-semibold text-emerald-700">
              Match ID: {matching.matchId} • Separate package &amp; bill preserved for privacy
            </p>
          )}
        </div>

        {matching?.conditions?.length > 0 && (
          <div className="card p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Order Matching Verification (6 Conditions)
            </h2>
            <MatchCheckVisualizer
              evaluation={{
                matched: matching.matched,
                conditions: matching.conditions,
                passedCount: matching.conditions.filter((c) => c.passed).length,
                totalConditions: matching.conditions.length,
                routeSummary: matching.routeSummary,
                explanation: matching.explanation,
              }}
            />
          </div>
        )}

        <PriceBreakdownCard
          title={`Your Private Invoice — ${order.orderId}`}
          badgeText={
            order.pricingTier === 'free_delivery'
              ? 'FREE Delivery Unlocked'
              : order.pricingTier === 'shared_15'
                ? '₹15 Shared Delivery'
                : 'Standard Rates'
          }
          productSubtotalPaise={order.productSubtotalPaise}
          deliveryFeePaise={order.deliveryFeePaise}
          handlingFeePaise={order.handlingFeePaise}
          smallCartFeePaise={order.smallCartFeePaise}
          savingsPaise={order.savingsPaise}
          finalAmountPaise={order.finalAmountPaise}
        />

        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={() => navigate('/orders')} className="btn-primary">
            Track My Order
            <ArrowRight className="h-4 w-4" />
          </button>
          <button onClick={() => navigate('/shop')} className="btn-secondary">
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  if (items.length === 0) {
    return (
      <div className="card p-12 text-center max-w-xl mx-auto space-y-3">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="text-sm text-slate-500">Add items before proceeding to checkout.</p>
        <Link to="/shop" className="btn-primary mt-2">
          Go to Shop
        </Link>
      </div>
    );
  }

  const normalBill = cart.normalBill;
  const preview = cart.eligibilityPreview;
  const isSmart = form.deliveryOption === 'smart_window';

  // Estimated preview if matched
  const estimatedDeliveryFee =
    isSmart && cart.poolSummary?.hasWaitingCompatibleOrder && preview?.matchingEligible
      ? preview.freeDeliveryEligible
        ? 0
        : 750
      : normalBill.deliveryFeePaise;
  const estimatedSmallCart =
    isSmart && cart.poolSummary?.hasWaitingCompatibleOrder && preview?.matchingEligible
      ? 0
      : normalBill.smallCartFeePaise;
  const estimatedFinal =
    normalBill.productSubtotalPaise +
    estimatedDeliveryFee +
    normalBill.handlingFeePaise +
    estimatedSmallCart;
  const estimatedSavings = Math.max(0, normalBill.finalAmountPaise - estimatedFinal);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Checkout</h1>
        <p className="text-sm text-slate-500">
          Review delivery details for <strong>{activeCustomer?.name}</strong> and choose your delivery option.
        </p>
      </div>

      <EligibilityBanner cart={cart} />

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Form Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Customer Details */}
          <div className="card p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">1. Customer &amp; Delivery Location</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="input-field"
                />
                {errors.customerName && <p className="mt-1 text-xs text-rose-600">{errors.customerName}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number (10 digits)</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                  className="input-field"
                />
                {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="input-field"
                />
                {errors.address && <p className="mt-1 text-xs text-rose-600">{errors.address}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Zone</label>
                <select
                  value={form.deliveryZone}
                  onChange={(e) => setForm({ ...form, deliveryZone: e.target.value })}
                  className="input-field"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fulfilment Store</label>
                <select
                  value={form.fulfilmentStore}
                  onChange={(e) => setForm({ ...form, fulfilmentStore: e.target.value })}
                  className="input-field"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} ({s.zone})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Delivery Option */}
          <div className="card p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">2. Choose Delivery Option</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, deliveryOption: 'normal' })}
                className={`text-left rounded-2xl border-2 p-4 transition ${
                  form.deliveryOption === 'normal'
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-sm text-slate-900">
                    <Zap className="h-4 w-4 text-slate-700" />
                    Option A: Normal Delivery
                  </span>
                  <span className="badge bg-slate-200 text-slate-700">Instant</span>
                </div>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  Dispatched immediately on an individual route. Standard delivery fee (₹30) and small-cart fee (₹30 if under ₹99) apply.
                </p>
                <div className="mt-3 text-sm font-extrabold text-slate-900">
                  {formatINRFromPaise(normalBill.finalAmountPaise)} total
                </div>
              </button>

              <button
                type="button"
                onClick={() => setForm({ ...form, deliveryOption: 'smart_window' })}
                className={`text-left rounded-2xl border-2 p-4 transition ${
                  form.deliveryOption === 'smart_window'
                    ? 'border-brand-500 bg-brand-50/70'
                    : 'border-slate-200 hover:border-brand-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-sm text-slate-900">
                    <Clock className="h-4 w-4 text-brand-600" />
                    Option B: Smart Window
                  </span>
                  <span className="badge bg-emerald-100 text-emerald-700">Save Fees</span>
                </div>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  Select a flexible 2-hour window. Match with a nearby order to pay ₹7.50 shared delivery (≥₹99) or FREE (≥₹149) with small-cart fee waived.
                </p>
                <div className="mt-3 text-xs font-semibold text-brand-700">
                  Est. wait: 20–35 mins • Matching is not guaranteed
                </div>
              </button>
            </div>

            {isSmart && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    Select Flexible Delivery Window
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {windows.map((w) => {
                      const active = form.deliveryWindow === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setForm({ ...form, deliveryWindow: w.id })}
                          className={`rounded-xl border px-3 py-2.5 text-center transition ${
                            active
                              ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
                          }`}
                        >
                          <div className="text-xs font-bold">{w.label}</div>
                          <div className={`text-[10px] mt-0.5 ${active ? 'text-brand-100' : 'text-slate-400'}`}>
                            ~{w.avgWaitMinutes}m avg wait
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* No-Match Fallback Disclosure */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900">
                      <strong>No-Match Fallback Preference (Disclosed Upfront):</strong> Matching is not guaranteed. If no compatible order is found before your window closes, we will never silently add fees. Choose how to proceed:
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <label
                      className={`flex items-start gap-2 rounded-xl border bg-white p-3 cursor-pointer text-xs ${
                        form.fallbackPreference === 'auto_normal' ? 'border-brand-500 ring-1 ring-brand-500' : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="fallbackPreference"
                        checked={form.fallbackPreference === 'auto_normal'}
                        onChange={() => setForm({ ...form, fallbackPreference: 'auto_normal' })}
                        className="mt-0.5 accent-brand-500"
                      />
                      <span>
                        <strong className="block text-slate-900">Automatic Fallback</strong>
                        I authorise normal delivery charges ({formatINRFromPaise(normalBill.finalAmountPaise)}) if no match is found.
                      </span>
                    </label>
                    <label
                      className={`flex items-start gap-2 rounded-xl border bg-white p-3 cursor-pointer text-xs ${
                        form.fallbackPreference === 'manual_confirm' ? 'border-brand-500 ring-1 ring-brand-500' : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="fallbackPreference"
                        checked={form.fallbackPreference === 'manual_confirm'}
                        onChange={() => setForm({ ...form, fallbackPreference: 'manual_confirm' })}
                        className="mt-0.5 accent-brand-500"
                      />
                      <span>
                        <strong className="block text-slate-900">Manual Confirmation</strong>
                        Ask me before processing whether to pay normal charges or cancel.
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="card p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">Cart Summary ({cart.totalQuantity} items)</h3>
            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 pr-1">
              {items.map((item) => (
                <div key={item.productId} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="truncate text-slate-700">
                    <span className="font-semibold">{item.quantity}×</span> {item.name}
                  </div>
                  <span className="font-semibold text-slate-900 shrink-0">
                    {formatINRFromPaise(item.lineTotalPaise)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <PriceBreakdownCard
            title={isSmart ? 'Smart Window Bill Preview' : 'Normal Delivery Bill'}
            badgeText={
              isSmart
                ? estimatedSavings > 0
                  ? 'Savings Preview'
                  : 'Waiting for Match'
                : 'Individual'
            }
            productSubtotalPaise={normalBill.productSubtotalPaise}
            deliveryFeePaise={estimatedDeliveryFee}
            handlingFeePaise={normalBill.handlingFeePaise}
            smallCartFeePaise={estimatedSmallCart}
            savingsPaise={estimatedSavings}
            finalAmountPaise={estimatedFinal}
          />

          {isSmart && estimatedSavings === 0 && (
            <div className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs text-slate-600">
              <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                Until a compatible order matches your window, your bill is estimated at normal rates ({formatINRFromPaise(normalBill.finalAmountPaise)}). Savings apply automatically once matched!
              </span>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
            {submitting
              ? 'Placing Order & Checking Matches...'
              : isSmart
                ? 'Confirm Smart Window Order'
                : 'Place Normal Order'}
          </button>
        </div>
      </div>
    </form>
  );
}
