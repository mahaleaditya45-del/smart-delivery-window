/**
 * Central domain constants for Smart Delivery Window.
 * All monetary amounts are represented strictly in INTEGER PAISE
 * (₹1 = 100 paise) to avoid floating-point rounding bugs.
 *
 * NOTE: These are illustrative prototype charges for the innovation challenge,
 * NOT official Swiggy tariffs.
 */

export const PRICING = Object.freeze({
  NORMAL_DELIVERY_FEE_PAISE: 3000, // ₹30.00 individual delivery fee
  HANDLING_FEE_PAISE: 900, // ₹9.00 per customer handling fee
  SMALL_CART_FEE_PAISE: 3000, // ₹30.00 small-cart fee when individual subtotal < ₹99
  THRESHOLD_MATCH_PAISE: 9900, // ₹99.00 combined product value threshold 1
  THRESHOLD_FREE_DELIVERY_PAISE: 14900, // ₹149.00 combined product value threshold 2
  SHARED_DELIVERY_FEE_PAISE: 1500, // ₹15.00 shared combined delivery fee (₹7.50 each)
});

export const CATEGORIES = Object.freeze([
  'Fruits',
  'Vegetables',
  'Dairy',
  'Snacks',
  'Beverages',
  'Personal Care',
  'Household Essentials',
  'Bakery',
  'Packaged Foods',
]);

export const DELIVERY_ZONES = Object.freeze([
  { id: 'Campus Zone 1', label: 'Campus Zone 1', description: 'North Hostel, Central Library & Faculty Quarters' },
  { id: 'Campus Zone 2', label: 'Campus Zone 2', description: 'South Residency, Sports Complex & Innovation Hub' },
  { id: 'Tech Park North', label: 'Tech Park North', description: 'Cyber Towers A–D & Co-working Block' },
  { id: 'Green Valley Sector 4', label: 'Green Valley Sector 4', description: 'Palm Meadows & Maple Apartments' },
]);

export const FULFILMENT_STORES = Object.freeze([
  { id: 'Store A', label: 'Store A', zone: 'Campus Zone 1', address: '12 Campus Main Road, Hub 1' },
  { id: 'Store B', label: 'Store B', zone: 'Campus Zone 1', address: '48 Hostel Link Road, Hub 2' },
  { id: 'Store C', label: 'Store C', zone: 'Campus Zone 2', address: '7 South Avenue, Hub 3' },
  { id: 'Store D', label: 'Store D', zone: 'Tech Park North', address: 'Gate 3 Service Bay, Hub 4' },
]);

export const DELIVERY_WINDOWS = Object.freeze([
  { id: '12 PM – 2 PM', label: '12 PM – 2 PM', startHour: 12, endHour: 14, avgWaitMinutes: 25 },
  { id: '2 PM – 4 PM', label: '2 PM – 4 PM', startHour: 14, endHour: 16, avgWaitMinutes: 30 },
  { id: '4 PM – 6 PM', label: '4 PM – 6 PM', startHour: 16, endHour: 18, avgWaitMinutes: 20 },
  { id: '6 PM – 8 PM', label: '6 PM – 8 PM', startHour: 18, endHour: 20, avgWaitMinutes: 35 },
]);

export const ORDER_STATUSES = Object.freeze([
  'Order Placed',
  'Searching for Compatible Order',
  'Compatible Order Found',
  'Orders Matched',
  'Rider Assigned',
  'Out for Delivery',
  'Delivered',
]);

export const EXTRA_ORDER_STATUSES = Object.freeze({
  AWAITING_MANUAL_FALLBACK: 'Awaiting Manual Confirmation',
  NORMAL_DELIVERY_FALLBACK: 'Proceeding with Normal Delivery',
  CANCELLED: 'Cancelled',
});

export const RIDER_DEFAULTS = Object.freeze({
  MAX_CAPACITY_ORDERS: 2,
  MAX_CAPACITY_WEIGHT_KG: 12,
  MAX_ROUTE_DETOUR_KM: 3.5,
  ESTIMATED_DETOUR_KM_SAME_ZONE: 1.4,
});

export function paiseToRupees(paise) {
  return Number((Math.round(paise) / 100).toFixed(2));
}

export function formatINR(paise) {
  const rupees = paiseToRupees(paise);
  const isWhole = Math.round(paise) % 100 === 0;
  return `₹${isWhole ? rupees.toFixed(0) : rupees.toFixed(2)}`;
}
