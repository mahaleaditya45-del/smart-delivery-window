import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  Route,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../services/api.js';
import { formatDateTime, formatINRFromPaise, getStatusBadgeStyle } from '../utils/format.js';

const TRACKING_STEPS = [
  'Order Placed',
  'Searching for Compatible Order',
  'Compatible Order Found',
  'Orders Matched',
  'Rider Assigned',
  'Out for Delivery',
  'Delivered',
];

export default function OrdersPage() {
  const { activeCustomer, activeCustomerId, switchCustomer, pushToast } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadOrders = useCallback(async () => {
    if (!activeCustomerId) return;
    setLoading(true);
    try {
      const res = await api.getCustomerOrders(activeCustomerId);
      setOrders(res.data || []);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeCustomerId, pushToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const advanceStatus = async (order) => {
    const currentIdx = TRACKING_STEPS.indexOf(order.orderStatus);
    if (currentIdx === -1 || currentIdx >= TRACKING_STEPS.length - 1) return;
    const nextStatus = TRACKING_STEPS[currentIdx + 1];
    setBusyId(order.orderId);
    try {
      await api.updateOrderStatus(
        order.orderId,
        nextStatus,
        `Simulated delivery progress moved to "${nextStatus}".`
      );
      pushToast(`Order ${order.orderId} → ${nextStatus}`);
      await loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleFallback = async (orderId, action) => {
    setBusyId(orderId);
    try {
      await api.submitFallbackDecision(orderId, action);
      pushToast(
        action === 'proceed_normal'
          ? 'Order switched to Normal Delivery with explicit confirmation.'
          : 'Order cancelled and removed from matching pool.',
        'info'
      );
      await loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            My Orders — {activeCustomer?.name || 'Customer'}
          </h1>
          <p className="text-sm text-slate-500">
            Showing ONLY orders belonging to <strong>{activeCustomer?.name}</strong> (simulated tracking). Partner order contents are strictly private.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => switchCustomer(activeCustomerId === 'cust-a' ? 'cust-b' : 'cust-a')}
            className="btn-secondary text-xs"
          >
            <Users className="h-3.5 w-3.5" />
            Switch to {activeCustomerId === 'cust-a' ? 'Customer B' : 'Customer A'}
          </button>
          <button onClick={loadOrders} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center space-y-3">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="text-lg font-bold text-slate-900">No orders yet</h2>
          <p className="text-sm text-slate-500">Place your first order to track live matching &amp; delivery steps.</p>
          <Link to="/shop" className="btn-primary mt-1">
            Start Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const activeIdx = TRACKING_STEPS.indexOf(order.orderStatus);
            const canAdvance =
              activeIdx >= 0 &&
              activeIdx < TRACKING_STEPS.length - 1 &&
              order.orderStatus !== 'Searching for Compatible Order';
            const isSearching = order.matchingStatus === 'searching';
            const isMatched = order.matchingStatus === 'matched';

            return (
              <div key={order.orderId} className="card overflow-hidden">
                {/* Order Header */}
                <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-slate-900">{order.orderId}</span>
                      <span className={`badge ${getStatusBadgeStyle(order.orderStatus)}`}>
                        {order.orderStatus}
                      </span>
                      {order.isSeededDemo && (
                        <span className="badge bg-slate-200/80 text-slate-600 text-[10px]">
                          Seeded History
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>Placed: {formatDateTime(order.createdAt)}</span>
                      <span>• {order.deliveryZone}</span>
                      <span>• {order.fulfilmentStore}</span>
                      <span>• Window: <strong>{order.deliveryWindow}</strong></span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-extrabold text-slate-900">
                      {formatINRFromPaise(order.finalAmountPaise)}
                    </div>
                    {order.savingsPaise > 0 && (
                      <div className="text-xs font-bold text-emerald-600">
                        Saved {formatINRFromPaise(order.savingsPaise)}!
                      </div>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 space-y-5">
                  {/* Matched Banner */}
                  {isMatched && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                      <div className="flex items-center gap-2">
                        <Route className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>
                          <strong>Shared Route Confirmed</strong> • Match ID: {order.matchId} • Paired Ref: {order.matchedPartnerOrderRef} ({order.pricingTier === 'free_delivery' ? 'FREE Delivery' : '₹15 Shared / ₹7.50 each'}). Partner items remain private.
                        </span>
                      </div>
                      <span className="font-semibold text-emerald-700">{order.sharedRouteStatus || 'Scheduled Shared Route'}</span>
                    </div>
                  )}

                  {/* Waiting + Fallback Controls */}
                  {isSearching && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 space-y-2.5">
                      <div className="flex items-start gap-2 text-xs text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <strong>Waiting for a compatible order in {order.deliveryWindow}.</strong>{' '}
                          {order.failureReason || 'Switch to the other demo customer and place a compatible order to match automatically!'}
                          <div className="mt-1 text-amber-800/90">
                            Fallback Preference: <strong>{order.fallbackPreference === 'auto_normal' ? 'Automatic Normal Delivery' : 'Manual Confirmation'}</strong>.
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleFallback(order.orderId, 'proceed_normal')}
                          disabled={busyId === order.orderId}
                          className="btn-secondary text-xs py-1.5"
                        >
                          Proceed with Normal Delivery ({formatINRFromPaise(order.normalFinalAmountPaise)})
                        </button>
                        <button
                          onClick={() => handleFallback(order.orderId, 'cancel')}
                          disabled={busyId === order.orderId}
                          className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
                        >
                          Cancel &amp; Remove from Pool
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 7-Step Simulated Order Tracking Timeline */}
                  {order.matchingStatus !== 'cancelled' && (
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                          <Truck className="h-3.5 w-3.5 text-brand-500" />
                          Simulated Order Tracking • {order.estimatedDeliveryText}
                        </h3>
                        {canAdvance && (
                          <button
                            onClick={() => advanceStatus(order)}
                            disabled={busyId === order.orderId}
                            className="btn-soft text-xs py-1.5 px-3"
                          >
                            Advance to “{TRACKING_STEPS[activeIdx + 1]}”
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        {TRACKING_STEPS.map((step, idx) => {
                          const completed = activeIdx >= idx;
                          const isCurrent = activeIdx === idx;
                          return (
                            <div
                              key={step}
                              className={`rounded-xl border p-2.5 text-center transition ${
                                isCurrent
                                  ? 'border-brand-500 bg-brand-50 text-brand-800 ring-1 ring-brand-500/30'
                                  : completed
                                    ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                                    : 'border-slate-200 bg-slate-50/60 text-slate-400'
                              }`}
                            >
                              <div className="flex justify-center mb-1">
                                {completed ? (
                                  <CheckCircle2 className={`h-4 w-4 ${isCurrent ? 'text-brand-600' : 'text-emerald-600'}`} />
                                ) : (
                                  <Clock className="h-4 w-4 text-slate-300" />
                                )}
                              </div>
                              <div className="text-[10px] font-semibold leading-tight">{step}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Order Items & Private Bill */}
                  <div className="grid gap-4 md:grid-cols-12 pt-2 border-t border-slate-100">
                    <div className="md:col-span-7 space-y-1.5">
                      <div className="text-xs font-bold text-slate-700 mb-1">
                        Your Sealed Package Items (Private)
                      </div>
                      {(order.items || []).map((item) => (
                        <div key={item.productId} className="flex items-center justify-between text-xs text-slate-600">
                          <span>
                            <strong>{item.quantity}×</strong> {item.name}
                          </span>
                          <span className="font-semibold text-slate-800">
                            {formatINRFromPaise(item.lineTotalPaise)}
                          </span>
                        </div>
                      ))}
                      {order.riderLabel && (
                        <div className="pt-2 text-[11px] text-slate-500">
                          Assigned: <strong>{order.riderLabel}</strong>
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-5 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs space-y-1.5">
                      <div className="font-bold text-slate-800 mb-1">Individual Bill Breakdown</div>
                      <div className="flex justify-between text-slate-600">
                        <span>Product Subtotal</span>
                        <span>{formatINRFromPaise(order.productSubtotalPaise)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Delivery Fee</span>
                        <span className={order.deliveryFeePaise === 0 ? 'text-emerald-600 font-bold' : ''}>
                          {order.deliveryFeePaise === 0 ? 'FREE' : formatINRFromPaise(order.deliveryFeePaise)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Handling Fee</span>
                        <span>{formatINRFromPaise(order.handlingFeePaise)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Small-Cart Fee</span>
                        <span className={order.smallCartFeePaise === 0 ? 'text-emerald-600 font-bold' : ''}>
                          {order.smallCartFeePaise === 0 ? 'WAIVED' : formatINRFromPaise(order.smallCartFeePaise)}
                        </span>
                      </div>
                      <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-sm">
                        <span>Total Paid</span>
                        <span>{formatINRFromPaise(order.finalAmountPaise)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
