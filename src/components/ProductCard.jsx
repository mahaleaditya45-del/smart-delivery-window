import React, { useState } from 'react';
import { Plus, Minus, Star, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { CATEGORY_EMOJI, formatINRFromPaise } from '../utils/format.js';

export default function ProductCard({ product }) {
  const { cart, addItem, updateItemQty } = useApp();
  const [imgError, setImgError] = useState(false);
  const [busy, setBusy] = useState(false);

  const existing = cart?.items?.find((i) => i.productId === product.productId);
  const qty = existing?.quantity || 0;
  const discountPct =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleAdd = async () => {
    setBusy(true);
    try {
      await addItem(product.productId, 1, product.name);
    } finally {
      setBusy(false);
    }
  };

  const handleQty = async (nextQty) => {
    setBusy(true);
    try {
      await updateItemQty(product.productId, nextQty);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card group flex flex-col overflow-hidden transition hover:shadow-soft hover:-translate-y-0.5">
      {/* Product Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {!imgError && product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50 text-center p-4">
            <span className="text-5xl mb-1">{CATEGORY_EMOJI[product.category] || '🛒'}</span>
            <span className="text-xs font-medium text-slate-500">{product.category}</span>
          </div>
        )}
        {discountPct > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-lg bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
            {discountPct}% OFF
          </span>
        )}
        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/90 backdrop-blur px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-sm">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {product.rating || '4.6'}
        </span>
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
          <span className="truncate">{product.category}</span>
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
            {product.unit}
          </span>
        </div>

        <h3 className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem]">
          {product.name}
        </h3>

        <p className="mt-1 text-xs text-slate-500 line-clamp-2 flex-1">
          {product.description}
        </p>

        {/* Price + Action */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-base font-bold text-slate-900">
              {formatINRFromPaise(product.pricePaise)}
            </div>
            {product.mrp && product.mrp > product.price && (
              <div className="text-[11px] text-slate-400 line-through">₹{product.mrp}</div>
            )}
          </div>

          {qty === 0 ? (
            <button
              onClick={handleAdd}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-500 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700 transition hover:bg-brand-500 hover:text-white disabled:opacity-50"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              ADD
            </button>
          ) : (
            <div className="inline-flex items-center rounded-xl bg-brand-500 text-white shadow-sm">
              <button
                onClick={() => handleQty(qty - 1)}
                disabled={busy}
                className="p-1.5 hover:bg-brand-600 rounded-l-xl transition"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[26px] text-center text-xs font-bold">{qty}</span>
              <button
                onClick={() => handleQty(qty + 1)}
                disabled={busy}
                className="p-1.5 hover:bg-brand-600 rounded-r-xl transition"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
