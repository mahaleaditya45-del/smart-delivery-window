import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  MapPin,
  Clock,
  Menu,
  X,
  Users,
  Sparkles,
  AlertTriangle,
  Database,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import ToastContainer from './ToastContainer.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/cart', label: 'My Cart' },
  { to: '/smart-window', label: 'Smart Delivery Window' },
  { to: '/orders', label: 'My Orders' },
  { to: '/dashboard', label: 'Demo Dashboard' },
  { to: '/profile', label: 'Customer Profile' },
];

export default function Layout({ children }) {
  const {
    customers,
    activeCustomerId,
    activeCustomer,
    switchCustomer,
    cartItemCount,
    meta,
    apiError,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Prototype Top Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs">
        <div className="mx-auto max-w-7xl px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-brand-400" />
            <span>
              Innovation Challenge Prototype • Simulated matching, tracking & illustrative tariffs (not an official Swiggy system)
            </span>
          </div>
          {meta?.databaseMode && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              <Database className="h-3 w-3 text-emerald-400" />
              {meta.databaseMode === 'mongodb' ? 'MongoDB Atlas Connected' : 'In-Memory Demo Store'}
            </div>
          )}
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Brand + Location */}
            <div className="flex items-center gap-4 min-w-0">
              <Link to="/" className="flex items-center gap-2.5 shrink-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-sm">
                  <Clock className="h-5 w-5" />
                </div>
                <div className="leading-tight">
                  <span className="block font-bold text-slate-900 text-sm sm:text-base tracking-tight">
                    Smart Delivery Window
                  </span>
                  <span className="hidden sm:block text-[11px] font-medium text-brand-600">
                    Flexible Order Matching
                  </span>
                </div>
              </Link>

              <div className="hidden lg:flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                <span className="font-semibold text-slate-800">
                  {activeCustomer?.deliveryZone || 'Campus Zone 1'}
                </span>
                <span className="text-slate-400">•</span>
                <span>{activeCustomer?.defaultStore || 'Store A'}</span>
              </div>
            </div>

            {/* Right controls: Customer Switcher + Cart + Mobile Toggle */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Demo Customer Switcher */}
              <div
                className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1"
                title="Switch independent demo customer accounts"
              >
                <Users className="hidden sm:block h-3.5 w-3.5 text-slate-400 ml-1.5 mr-1" />
                {(customers.length
                  ? customers
                  : [
                      { userId: 'cust-a', name: 'Customer A' },
                      { userId: 'cust-b', name: 'Customer B' },
                    ]
                ).map((cust) => {
                  const active = activeCustomerId === cust.userId;
                  return (
                    <button
                      key={cust.userId}
                      onClick={() => switchCustomer(cust.userId)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? cust.userId === 'cust-a'
                            ? 'bg-brand-500 text-white shadow-sm'
                            : 'bg-teal-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      <span className="hidden sm:inline">{cust.name}</span>
                      <span className="sm:hidden">{cust.userId === 'cust-a' ? 'A' : 'B'}</span>
                    </button>
                  );
                })}
              </div>

              {/* Persistent Cart Button */}
              <Link
                to="/cart"
                className="relative inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <ShoppingCart className="h-4 w-4 text-brand-400" />
                <span className="hidden sm:inline">Cart</span>
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1.5 text-[11px] font-bold text-white">
                  {cartItemCount}
                </span>
              </Link>

              {/* Mobile Hamburger */}
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="inline-flex md:hidden items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Desktop 7-Item Navigation Row */}
          <nav className="hidden md:flex items-center gap-1 border-t border-slate-100 py-2 overflow-x-auto no-scrollbar">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
                {item.to === '/cart' && cartItemCount > 0 && (
                  <span className="ml-1.5 rounded-full bg-brand-500/15 px-1.5 py-0.5 text-[11px] font-bold text-brand-700">
                    {cartItemCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg">
            <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-brand-500" />
              <span className="font-semibold text-slate-800">{activeCustomer?.deliveryZone || 'Campus Zone 1'}</span>
              <span>•</span>
              <span>{activeCustomer?.defaultStore || 'Store A'}</span>
            </div>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                <span>{item.label}</span>
                {item.to === '/cart' && cartItemCount > 0 && (
                  <span className="rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">
                    {cartItemCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      {/* API Error Notice */}
      {apiError && (
        <div className="bg-rose-50 border-b border-rose-200">
          <div className="mx-auto max-w-7xl px-4 py-2.5 flex items-center gap-2 text-sm text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>API Connection Issue:</strong> {apiError}. Ensure the backend server is running (`npm run dev:api`) or Vercel API routes are deployed.
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:py-8" key={location.pathname}>
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-7xl px-4 py-8 grid gap-6 md:grid-cols-3 text-sm">
          <div>
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500 text-white">
                <Clock className="h-4 w-4" />
              </div>
              Smart Delivery Window
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              An innovation challenge prototype demonstrating how voluntary flexible delivery windows enable quick-commerce platforms to match compatible orders, share delivery routes, and reduce last-mile costs.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 mb-2">Explore</h4>
            <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-600">
              {NAV_ITEMS.map((item) => (
                <Link key={item.to} to={item.to} className="hover:text-brand-600">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 mb-2">Prototype Disclosure</h4>
            <p className="text-xs leading-relaxed text-slate-500">
              This project is an independent hackathon prototype and is <strong>not</strong> affiliated with or officially connected to Swiggy. All delivery fees, handling charges, small-cart fees, routes, and rider tracking events are illustrative simulations.
            </p>
          </div>
        </div>
      </footer>

      <ToastContainer />
    </div>
  );
}
