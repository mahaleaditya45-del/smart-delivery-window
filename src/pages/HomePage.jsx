import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  Truck,
  ShieldCheck,
  Percent,
  User,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useApp } from '../context/AppContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import EligibilityBanner from '../components/EligibilityBanner.jsx';
import { CATEGORY_EMOJI, formatINRFromPaise } from '../utils/format.js';

export default function HomePage() {
  const { activeCustomer, cart } = useApp();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          api.getProducts({}),
          api.getCategories(),
        ]);
        if (active) {
          setProducts(prodRes.data || []);
          setCategories(catRes.data || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/shop${searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : ''}`);
  };

  const popular = products.filter((p) => p.featuredGroup === 'popular').slice(0, 8);
  const recommended = products.filter((p) => p.featuredGroup === 'recommended').slice(0, 4);
  const recent = products.filter((p) => p.featuredGroup === 'recent').slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Top Location + Search + Profile Row */}
      <section className="card p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-brand-50 border border-brand-100 px-3.5 py-2.5 shrink-0">
            <MapPin className="h-4 w-4 text-brand-600" />
            <div className="text-xs leading-tight">
              <div className="font-bold text-slate-900">
                {activeCustomer?.deliveryZone || 'Campus Zone 1'}
              </div>
              <div className="text-slate-500">
                Fulfilment: {activeCustomer?.defaultStore || 'Store A'}
              </div>
            </div>
          </div>

          <form onSubmit={handleSearch} className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bananas, milk, bread, snacks, essentials..."
              className="input-field pl-10 pr-24"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-brand-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-600 transition"
            >
              Search
            </button>
          </form>

          <Link
            to="/profile"
            className="hidden md:inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
          >
            <div
              className="flex h-7 w-7 items-center justify-center rounded-full text-white text-xs font-bold"
              style={{ backgroundColor: activeCustomer?.avatarColor || '#f97316' }}
            >
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="text-left leading-tight">
              <div>{activeCustomer?.name || 'Customer A'}</div>
              <div className="text-[11px] font-normal text-slate-500">
                Cart: {formatINRFromPaise(cart?.subtotalPaise || 0)}
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Hero Promotional Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-brand-900 text-white p-6 sm:p-10">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />

        <div className="relative grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-brand-200">
              <Sparkles className="h-3.5 w-3.5" />
              Innovation Challenge Prototype
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Share a Delivery Window.
              <span className="block text-brand-400">Cut Delivery Fees up to 100%.</span>
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-slate-300 leading-relaxed">
              Instead of paying full individual delivery &amp; small-cart fees on every small grocery order, choose a flexible window. Compatible orders in your zone share one rider route — separate sealed packages, separate bills, smarter prices.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/shop" className="btn-primary text-sm px-6 py-3">
                Shop Groceries
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition"
              >
                Open Judge Simulator
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur p-4">
              <div className="text-xs font-semibold text-brand-200">Threshold 1 • ₹99+</div>
              <div className="mt-1 text-2xl font-extrabold">₹7.50</div>
              <div className="text-xs text-slate-300 mt-0.5">
                delivery per order (₹15 shared) + ₹0 small-cart fee
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 backdrop-blur p-4">
              <div className="text-xs font-semibold text-emerald-200">Threshold 2 • ₹149+</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-300">FREE</div>
              <div className="text-xs text-emerald-100/90 mt-0.5">
                delivery for both orders + ₹0 small-cart fee
              </div>
            </div>
            <div className="col-span-2 rounded-2xl border border-white/15 bg-white/10 backdrop-blur p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-300">Live Example: Customer A (₹45) + Customer B (₹54)</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  ₹237 combined normal → <span className="text-emerald-300">₹132 matched</span>
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-white">
                Save ₹105
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Eligibility Strip */}
      <EligibilityBanner cart={cart} />

      {/* Grocery Categories */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Shop by Category</h2>
            <p className="text-xs text-slate-500">9 curated grocery essentials categories</p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="card group flex flex-col items-center justify-center p-3 text-center transition hover:border-brand-300 hover:bg-brand-50/40"
            >
              <span className="text-2xl sm:text-3xl transition group-hover:scale-110">
                {CATEGORY_EMOJI[cat.name] || '🛒'}
              </span>
              <span className="mt-1.5 text-[11px] font-semibold text-slate-800 leading-tight line-clamp-2">
                {cat.name}
              </span>
              <span className="text-[10px] text-slate-400">{cat.count} items</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Products */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Popular Everyday Picks</h2>
            <p className="text-xs text-slate-500">Fast-moving items frequently combined in Campus Zone 1</p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1">
            Browse all {products.length} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card h-72 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {popular.map((p) => (
              <ProductCard key={p.productId} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Promotional Split Banners */}
      <section className="grid gap-4 md:grid-cols-2">
        <Link
          to="/smart-window"
          className="rounded-2xl bg-gradient-to-r from-brand-500 to-amber-500 p-6 text-white flex items-center justify-between gap-4 shadow-soft hover:brightness-[1.03] transition"
        >
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
              <Clock className="h-3 w-3" /> SMART DELIVERY WINDOW
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold">Waive Small-Cart Fees Together</h3>
            <p className="text-xs sm:text-sm text-brand-50">
              Combine ₹99 for ₹15 shared delivery or ₹149 for ₹0 free delivery.
            </p>
          </div>
          <ArrowRight className="h-6 w-6 shrink-0" />
        </Link>

        <Link
          to="/dashboard"
          className="rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-600 p-6 text-white flex items-center justify-between gap-4 shadow-soft hover:brightness-[1.03] transition"
        >
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
              <Percent className="h-3 w-3" /> FOR HACKATHON JUDGES
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold">Try the Interactive Simulator</h3>
            <p className="text-xs sm:text-sm text-emerald-50">
              Test all 7 scenarios live with real 6-condition matching &amp; paise-exact pricing.
            </p>
          </div>
          <ArrowRight className="h-6 w-6 shrink-0" />
        </Link>
      </section>

      {/* Recommended Products */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Recommended for Your Zone</h2>
          <Link to="/shop" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            See more
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {recommended.map((p) => (
            <ProductCard key={p.productId} product={p} />
          ))}
        </div>
      </section>

      {/* Recently Added Products */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Recently Added</h2>
          <Link to="/shop" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            Shop all
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {recent.map((p) => (
            <ProductCard key={p.productId} product={p} />
          ))}
        </div>
      </section>

      {/* Trust / Benefit Highlights */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Truck,
            title: 'One Rider, Two Homes',
            desc: 'Matches only orders in the same zone, store & compatible window to eliminate duplicate trips.',
          },
          {
            icon: ShieldCheck,
            title: 'Private Bags & Separate Bills',
            desc: 'Customers receive individually sealed packages and private invoices — never exposing shopping details.',
          },
          {
            icon: Clock,
            title: 'Transparent Fallback Guarantee',
            desc: 'Matching is never forced or hidden. Choose auto-fallback or manual confirmation at checkout.',
          },
        ].map((item) => (
          <div key={item.title} className="card p-5 flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <item.icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
