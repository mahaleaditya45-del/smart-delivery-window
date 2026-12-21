import React from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Store,
  ShoppingCart,
  Package,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINRFromPaise } from '../utils/format.js';

export default function ProfilePage() {
  const {
    customers,
    activeCustomerId,
    activeCustomer,
    switchCustomer,
    cart,
    resetAllDemoData,
  } = useApp();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Customer Profile</h1>
        <p className="text-sm text-slate-500">
          Switch between two independent simulated demo accounts to test live Smart Delivery Window order matching.
        </p>
      </div>

      {/* Customer Switcher Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {customers.map((cust) => {
          const isActive = cust.userId === activeCustomerId;
          return (
            <button
              key={cust.userId}
              onClick={() => switchCustomer(cust.userId)}
              className={`text-left card p-5 transition border-2 ${
                isActive
                  ? 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/15'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-white font-bold shadow-sm"
                    style={{ backgroundColor: cust.avatarColor || '#f97316' }}
                  >
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-base font-bold text-slate-900">{cust.name}</div>
                    <div className="text-xs text-slate-500">{cust.demoIdentifier}</div>
                  </div>
                </div>
                {isActive && (
                  <span className="badge bg-brand-500 text-white">Active</span>
                )}
              </div>
              <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                  <span>{cust.deliveryZone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Store className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>Default Store: {cust.defaultStore}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Account Details */}
      {activeCustomer && (
        <div className="card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Active Account Details — {activeCustomer.name}
            </h2>
            <span className="badge bg-slate-100 text-slate-700">Simulated Demo Identity</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 flex items-center gap-3">
              <Mail className="h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <div className="text-[11px] text-slate-500">Demo Email</div>
                <div className="font-semibold text-slate-900">{activeCustomer.email}</div>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 flex items-center gap-3">
              <Phone className="h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <div className="text-[11px] text-slate-500">Phone</div>
                <div className="font-semibold text-slate-900">+91 {activeCustomer.phone}</div>
              </div>
            </div>
            <div className="sm:col-span-2 rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 flex items-center gap-3">
              <MapPin className="h-4 w-4 text-brand-500 shrink-0" />
              <div>
                <div className="text-[11px] text-slate-500">Saved Delivery Address</div>
                <div className="font-semibold text-slate-900">{activeCustomer.address}</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/cart" className="btn-primary text-xs">
              <ShoppingCart className="h-4 w-4" />
              My Cart ({cart?.totalQuantity || 0} • {formatINRFromPaise(cart?.subtotalPaise || 0)})
            </Link>
            <Link to="/orders" className="btn-secondary text-xs">
              <Package className="h-4 w-4" />
              View My Orders
            </Link>
            <button onClick={resetAllDemoData} className="btn-secondary text-xs ml-auto">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Carts (₹45 / ₹54)
            </button>
          </div>
        </div>
      )}

      {/* Privacy Guarantee */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-900 leading-relaxed">
          <strong className="block text-sm mb-1">Strict Customer Privacy Architecture</strong>
          Even when Customer A and Customer B are matched onto one shared delivery route, each customer keeps an independent Order ID, sealed package, private product list, private bill, and separate payment amount. Only the delivery route is shared.
        </div>
      </div>
    </div>
  );
}
