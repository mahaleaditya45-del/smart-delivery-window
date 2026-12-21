import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import EligibilityBanner from '../components/EligibilityBanner.jsx';
import PriceBreakdownCard from '../components/PriceBreakdownCard.jsx';
import { CATEGORY_EMOJI, formatINRFromPaise } from '../utils/format.js';

export default function CartPage() {
  const {
    activeCustomer,
    cart,
    cartLoading,
    updateItemQty,
    removeItem,
    clearActiveCart,
    switchCustomer,
    activeCustomerId,
  } = useApp();

  const items = cart?.items || [];
  const normalBill = cart?.normalBill || {
    productSubtotalPaise: 0,
    deliveryFeePaise: 0,
    handlingFeePaise: 0,
    smallCartFeePaise: 0,
    finalAmountPaise: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            My Cart — {activeCustomer?.name || 'Customer'}
          </h1>
          <p className="text-sm text-slate-500">
            Independent shopping cart for {activeCustomer?.deliveryZone || 'Campus Zone 1'} • {activeCustomer?.defaultStore || 'Store A'}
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
          {items.length > 0 && (
            <button onClick={clearActiveCart} className="btn-secondary text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200">
              <Trash2 className="h-3.5 w-3.5" />
              Clear Cart
            </button>
          )}
        </div>
      </div>

      {/* Live Eligibility Indicator */}
      <EligibilityBanner cart={cart} />

      {cartLoading && items.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">Loading cart...</div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Your cart is empty</h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Add groceries for {activeCustomer?.name} to calculate pricing and test Smart Delivery Window matching.
          </p>
          <div className="pt-2">
            <Link to="/shop" className="btn-primary">
              Browse Products
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-3">
            {items.map((item) => (
              <div
                key={item.productId}
                className="card p-4 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="h-20 w-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <span className="text-3xl">{CATEGORY_EMOJI[item.category] || '🛒'}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-medium text-slate-500">
                    {item.category} • {item.unit}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 truncate">{item.name}</h3>
                  <div className="mt-1 text-xs text-slate-600">
                    Unit price: <strong>{formatINRFromPaise(item.unitPricePaise)}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                    <button
                      onClick={() => updateItemQty(item.productId, item.quantity - 1)}
                      className="p-2 text-slate-700 hover:bg-white rounded-l-xl transition"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[30px] text-center text-sm font-bold text-slate-900">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateItemQty(item.productId, item.quantity + 1)}
                      className="p-2 text-slate-700 hover:bg-white rounded-r-xl transition"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="min-w-[70px] text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {formatINRFromPaise(item.lineTotalPaise)}
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(item.productId, item.name)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            <div className="pt-2">
              <Link to="/shop" className="btn-secondary">
                <ArrowLeft className="h-4 w-4" />
                Continue Shopping
              </Link>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            <PriceBreakdownCard
              title="Normal Individual Bill Estimate"
              badgeText="Before Matching"
              productSubtotalPaise={normalBill.productSubtotalPaise}
              deliveryFeePaise={normalBill.deliveryFeePaise}
              handlingFeePaise={normalBill.handlingFeePaise}
              smallCartFeePaise={normalBill.smallCartFeePaise}
              finalAmountPaise={normalBill.finalAmountPaise}
            />

            <Link to="/checkout" className="btn-primary w-full py-3 text-base">
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>

            <p className="text-center text-xs text-slate-500">
              Select <strong>Smart Delivery Window</strong> on checkout to waive small-cart fees &amp; cut delivery charges.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
