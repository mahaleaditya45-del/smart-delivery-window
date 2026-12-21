export function formatINRFromPaise(paise = 0) {
  const safe = Math.round(Number(paise) || 0);
  const rupees = safe / 100;
  return safe % 100 === 0 ? `₹${rupees.toFixed(0)}` : `₹${rupees.toFixed(2)}`;
}

export function formatINR(rupees = 0) {
  const n = Number(rupees) || 0;
  const paise = Math.round(n * 100);
  return paise % 100 === 0 ? `₹${(paise / 100).toFixed(0)}` : `₹${(paise / 100).toFixed(2)}`;
}

export function formatTime(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CATEGORY_EMOJI = {
  Fruits: '🍎',
  Vegetables: '🥦',
  Dairy: '🥛',
  Snacks: '🍪',
  Beverages: '☕',
  'Personal Care': '🧴',
  'Household Essentials': '🧽',
  Bakery: '🍞',
  'Packaged Foods': '🍜',
};

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'Orders Matched':
    case 'Compatible Order Found':
    case 'Delivered':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'Searching for Compatible Order':
    case 'Awaiting Manual Confirmation':
      return 'bg-amber-50 text-amber-700 border border-amber-200';
    case 'Rider Assigned':
    case 'Out for Delivery':
      return 'bg-sky-50 text-sky-700 border border-sky-200';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700 border border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}
