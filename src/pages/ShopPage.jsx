import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, ShoppingCart, X } from 'lucide-react';
import { api } from '../services/api.js';
import { useApp } from '../context/AppContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { CATEGORY_EMOJI, formatINRFromPaise } from '../utils/format.js';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cart } = useApp();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [sort, setSort] = useState('featured');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getCategories().then((r) => setCategories(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'All';
    const paramSearch = searchParams.get('search') || '';
    setCategory(paramCat);
    setSearch(paramSearch);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .getProducts({ search, category, sort })
        .then((res) => {
          if (active) setProducts(res.data || []);
        })
        .catch(() => {
          if (active) setProducts([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, sort]);

  const updateFilter = (nextCat, nextSearch = search) => {
    const params = {};
    if (nextCat && nextCat !== 'All') params.category = nextCat;
    if (nextSearch.trim()) params.search = nextSearch.trim();
    setSearchParams(params);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Grocery Store</h1>
          <p className="text-sm text-slate-500">
            Browse fresh produce, dairy, snacks &amp; household staples. Prices in INR.
          </p>
        </div>
        {cart?.totalQuantity > 0 && (
          <Link to="/cart" className="btn-primary">
            <ShoppingCart className="h-4 w-4" />
            View Cart ({cart.totalQuantity}) • {formatINRFromPaise(cart.subtotalPaise)}
          </Link>
        )}
      </div>

      {/* Search + Sort Bar */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              updateFilter(category, e.target.value);
            }}
            placeholder="Search by name, description, or tag..."
            className="input-field pl-10 pr-9"
          />
          {search && (
            <button
              onClick={() => {
                setSearch('');
                updateFilter(category, '');
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="h-4 w-4 text-slate-400" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="input-field w-auto min-w-[170px]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => updateFilter('All')}
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold border transition ${
            category === 'All'
              ? 'border-brand-500 bg-brand-500 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.name}
            onClick={() => updateFilter(cat.name)}
            className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
              category === cat.name
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
            }`}
          >
            <span>{CATEGORY_EMOJI[cat.name] || '🛒'}</span>
            <span>{cat.name}</span>
            <span className={`text-[10px] ${category === cat.name ? 'text-brand-100' : 'text-slate-400'}`}>
              ({cat.count})
            </span>
          </button>
        ))}
      </div>

      {/* Result Count */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong className="text-slate-800">{products.length}</strong> product
          {products.length === 1 ? '' : 's'}
          {category !== 'All' && ` in ${category}`}
          {search && ` matching “${search}”`}
        </span>
        {(category !== 'All' || search) && (
          <button
            onClick={() => {
              setSearch('');
              updateFilter('All', '');
            }}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card h-72 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-base font-bold text-slate-800">No products found</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing your search term or switching category.</p>
          <button
            onClick={() => {
              setSearch('');
              updateFilter('All', '');
            }}
            className="btn-primary mt-4"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.productId} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
