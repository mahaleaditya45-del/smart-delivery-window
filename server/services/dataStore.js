import crypto from 'crypto';
import { connectDB, getDBMode } from '../config/db.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Match } from '../models/Match.js';
import { SEED_PRODUCTS, SEED_CUSTOMERS, SEED_INITIAL_CARTS } from '../data/seedData.js';
import { calculateIndividualNormalBill } from './pricingEngine.js';

/**
 * In-memory fallback store used ONLY when MONGODB_URI is not configured
 * (or unreachable locally when REQUIRE_MONGODB !== 'true').
 * Stored on globalThis so Vite/nodemon hot-reloads or Vercel warm lambdas stay consistent.
 */
function getMemoryStore() {
  if (!globalThis.__sdwMemoryStore) {
    globalThis.__sdwMemoryStore = {
      seeded: false,
      users: new Map(),
      products: new Map(),
      carts: new Map(),
      orders: new Map(),
      matches: new Map(),
      lockSet: new Set(),
    };
  }
  return globalThis.__sdwMemoryStore;
}

function buildCartItems(rawItems, productMap) {
  const items = [];
  let subtotalPaise = 0;
  let totalQuantity = 0;
  let totalWeightKg = 0;

  for (const entry of rawItems) {
    const prod = productMap.get(entry.productId);
    if (!prod) continue;
    const quantity = Math.max(1, Math.min(50, Math.round(Number(entry.quantity) || 1)));
    const lineTotalPaise = prod.pricePaise * quantity;
    items.push({
      productId: prod.productId,
      name: prod.name,
      unit: prod.unit,
      category: prod.category,
      imageUrl: prod.imageUrl,
      unitPricePaise: prod.pricePaise,
      quantity,
      lineTotalPaise,
      weightKg: prod.weightKg || 0.4,
    });
    subtotalPaise += lineTotalPaise;
    totalQuantity += quantity;
    totalWeightKg += (prod.weightKg || 0.4) * quantity;
  }

  return {
    items,
    subtotalPaise,
    totalQuantity,
    totalWeightKg: Number(totalWeightKg.toFixed(2)),
  };
}

function stripMongoDoc(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') {
    const obj = doc.toObject();
    delete obj.__v;
    return obj;
  }
  return { ...doc };
}

export function generateId(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function ensureInitialized() {
  await connectDB();
  const mode = getDBMode();

  if (mode === 'mongodb') {
    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      await Product.insertMany(SEED_PRODUCTS);
    }
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      await User.insertMany(SEED_CUSTOMERS);
    }
    const products = await Product.find({}).lean();
    const productMap = new Map(products.map((p) => [p.productId, p]));

    for (const cust of SEED_CUSTOMERS) {
      const existingCart = await Cart.findOne({ customerId: cust.userId });
      if (!existingCart) {
        const computed = buildCartItems(SEED_INITIAL_CARTS[cust.userId] || [], productMap);
        await Cart.create({
          cartId: `cart-${cust.userId}`,
          customerId: cust.userId,
          ...computed,
        });
      }
    }
    await seedInitialDemoOrdersIfEmpty('mongodb', productMap);
    return { mode: 'mongodb' };
  }

  // Memory fallback
  const mem = getMemoryStore();
  if (!mem.seeded) {
    for (const prod of SEED_PRODUCTS) {
      mem.products.set(prod.productId, { ...prod });
    }
    for (const cust of SEED_CUSTOMERS) {
      mem.users.set(cust.userId, { ...cust, createdAt: new Date().toISOString() });
      const computed = buildCartItems(SEED_INITIAL_CARTS[cust.userId] || [], mem.products);
      mem.carts.set(cust.userId, {
        cartId: `cart-${cust.userId}`,
        customerId: cust.userId,
        ...computed,
        updatedAt: new Date().toISOString(),
      });
    }
    await seedInitialDemoOrdersIfEmpty('memory', mem.products);
    mem.seeded = true;
  }
  return { mode: 'memory' };
}

/**
 * Seeds zero active pending orders so Customer A & Customer B start clean for a live judge demo,
 * while seeding 2 completed historical demo matches so the Analytics Dashboard immediately
 * shows realistic KPIs & charts derived from real stored Match & Order records!
 */
async function seedInitialDemoOrdersIfEmpty(mode, productMap) {
  const existingOrders =
    mode === 'mongodb' ? await Order.countDocuments() : getMemoryStore().orders.size;
  if (existingOrders > 0) return;

  const banana = productMap.get('prod-bananas');
  const coriander = productMap.get('prod-coriander');
  const milk = productMap.get('prod-amul-milk');
  const parleg = productMap.get('prod-parle-g');
  const oats = productMap.get('prod-oats');
  const butter = productMap.get('prod-amul-butter');
  const maggi = productMap.get('prod-maggi');
  const chips = productMap.get('prod-lays-magic');

  if (!banana || !coriander || !milk || !parleg || !oats || !butter || !maggi || !chips) return;

  const now = Date.now();
  const makeItem = (p, qty) => ({
    productId: p.productId,
    name: p.name,
    unit: p.unit,
    category: p.category,
    imageUrl: p.imageUrl,
    unitPricePaise: p.pricePaise,
    quantity: qty,
    lineTotalPaise: p.pricePaise * qty,
    weightKg: p.weightKg || 0.4,
  });

  // Historical Match 1: Mathematical Example 1 (₹45 + ₹54 = ₹99, Shared ₹15)
  const histNormalA1 = calculateIndividualNormalBill(4500);
  const histNormalB1 = calculateIndividualNormalBill(5400);
  const ordA1 = {
    orderId: 'SDW-DEMO-101',
    customerId: 'cust-a',
    customerName: 'Customer A',
    phone: '9876543210',
    address: 'Block B-204, North Hostel, Campus Zone 1',
    items: [makeItem(banana, 1), makeItem(coriander, 1)],
    productSubtotalPaise: 4500,
    totalWeightKg: 0.8,
    deliveryOption: 'smart_window',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: '12 PM – 2 PM',
    fallbackPreference: 'auto_normal',
    orderStatus: 'Delivered',
    matchingStatus: 'matched',
    matchId: 'MATCH-DEMO-1',
    matchedPartnerOrderRef: 'SDW-DEMO-102',
    sharedRouteStatus: 'Completed',
    pricingTier: 'shared_15',
    deliveryFeePaise: 750,
    handlingFeePaise: 900,
    smallCartFeePaise: 0,
    discountPaise: 5250,
    finalAmountPaise: 6150,
    normalFinalAmountPaise: histNormalA1.finalAmountPaise,
    savingsPaise: 5250,
    isLockedForMatch: true,
    estimatedDeliveryText: 'Delivered in 12 PM – 2 PM window (Simulated)',
    riderLabel: 'Rider R-102 (Simulated)',
    statusHistory: [
      { status: 'Order Placed', note: 'Historical demo order seeded', timestamp: new Date(now - 7200000) },
      { status: 'Orders Matched', note: 'Paired on ₹15 shared route (Threshold 1: ≥ ₹99)', timestamp: new Date(now - 6600000) },
      { status: 'Delivered', note: 'Package delivered (Simulated)', timestamp: new Date(now - 3600000) },
    ],
    isSeededDemo: true,
    createdAt: new Date(now - 7200000),
  };
  const ordB1 = {
    orderId: 'SDW-DEMO-102',
    customerId: 'cust-b',
    customerName: 'Customer B',
    phone: '9876501234',
    address: 'Block B-312, North Hostel, Campus Zone 1',
    items: [makeItem(milk, 1), makeItem(parleg, 1)],
    productSubtotalPaise: 5400,
    totalWeightKg: 0.74,
    deliveryOption: 'smart_window',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: '12 PM – 2 PM',
    fallbackPreference: 'auto_normal',
    orderStatus: 'Delivered',
    matchingStatus: 'matched',
    matchId: 'MATCH-DEMO-1',
    matchedPartnerOrderRef: 'SDW-DEMO-101',
    sharedRouteStatus: 'Completed',
    pricingTier: 'shared_15',
    deliveryFeePaise: 750,
    handlingFeePaise: 900,
    smallCartFeePaise: 0,
    discountPaise: 5250,
    finalAmountPaise: 7050,
    normalFinalAmountPaise: histNormalB1.finalAmountPaise,
    savingsPaise: 5250,
    isLockedForMatch: true,
    estimatedDeliveryText: 'Delivered in 12 PM – 2 PM window (Simulated)',
    riderLabel: 'Rider R-102 (Simulated)',
    statusHistory: [
      { status: 'Order Placed', note: 'Historical demo order seeded', timestamp: new Date(now - 7000000) },
      { status: 'Orders Matched', note: 'Paired on ₹15 shared route (Threshold 1: ≥ ₹99)', timestamp: new Date(now - 6600000) },
      { status: 'Delivered', note: 'Package delivered (Simulated)', timestamp: new Date(now - 3500000) },
    ],
    isSeededDemo: true,
    createdAt: new Date(now - 7000000),
  };

  // Historical Match 2: Mathematical Example 2 (₹100 + ₹60 = ₹160, Free Delivery)
  const histNormalA2 = calculateIndividualNormalBill(10000);
  const histNormalB2 = calculateIndividualNormalBill(6000);
  const ordA2 = {
    orderId: 'SDW-DEMO-201',
    customerId: 'cust-a',
    customerName: 'Customer A',
    phone: '9876543210',
    address: 'Block B-204, North Hostel, Campus Zone 1',
    items: [makeItem(oats, 1)],
    productSubtotalPaise: 10000,
    totalWeightKg: 0.52,
    deliveryOption: 'smart_window',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: '2 PM – 4 PM',
    fallbackPreference: 'auto_normal',
    orderStatus: 'Delivered',
    matchingStatus: 'matched',
    matchId: 'MATCH-DEMO-2',
    matchedPartnerOrderRef: 'SDW-DEMO-202',
    sharedRouteStatus: 'Completed',
    pricingTier: 'free_delivery',
    deliveryFeePaise: 0,
    handlingFeePaise: 900,
    smallCartFeePaise: 0,
    discountPaise: 3000,
    finalAmountPaise: 10900,
    normalFinalAmountPaise: histNormalA2.finalAmountPaise,
    savingsPaise: 3000,
    isLockedForMatch: true,
    estimatedDeliveryText: 'Delivered in 2 PM – 4 PM window (Simulated)',
    riderLabel: 'Rider R-108 (Simulated)',
    statusHistory: [
      { status: 'Order Placed', note: 'Historical demo order seeded', timestamp: new Date(now - 5400000) },
      { status: 'Orders Matched', note: 'Paired with Free Delivery (Threshold 2: ≥ ₹149)', timestamp: new Date(now - 5000000) },
      { status: 'Delivered', note: 'Package delivered (Simulated)', timestamp: new Date(now - 2400000) },
    ],
    isSeededDemo: true,
    createdAt: new Date(now - 5400000),
  };
  const ordB2 = {
    orderId: 'SDW-DEMO-202',
    customerId: 'cust-b',
    customerName: 'Customer B',
    phone: '9876501234',
    address: 'Block B-312, North Hostel, Campus Zone 1',
    items: [makeItem(butter, 1)],
    productSubtotalPaise: 6000,
    totalWeightKg: 0.12,
    deliveryOption: 'smart_window',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: '2 PM – 4 PM',
    fallbackPreference: 'auto_normal',
    orderStatus: 'Delivered',
    matchingStatus: 'matched',
    matchId: 'MATCH-DEMO-2',
    matchedPartnerOrderRef: 'SDW-DEMO-201',
    sharedRouteStatus: 'Completed',
    pricingTier: 'free_delivery',
    deliveryFeePaise: 0,
    handlingFeePaise: 900,
    smallCartFeePaise: 0,
    discountPaise: 6000,
    finalAmountPaise: 6900,
    normalFinalAmountPaise: histNormalB2.finalAmountPaise,
    savingsPaise: 6000,
    isLockedForMatch: true,
    estimatedDeliveryText: 'Delivered in 2 PM – 4 PM window (Simulated)',
    riderLabel: 'Rider R-108 (Simulated)',
    statusHistory: [
      { status: 'Order Placed', note: 'Historical demo order seeded', timestamp: new Date(now - 5200000) },
      { status: 'Orders Matched', note: 'Paired with Free Delivery (Threshold 2: ≥ ₹149)', timestamp: new Date(now - 5000000) },
      { status: 'Delivered', note: 'Package delivered (Simulated)', timestamp: new Date(now - 2300000) },
    ],
    isSeededDemo: true,
    createdAt: new Date(now - 5200000),
  };

  // 1 Normal unmatched historical order (₹35 = Maggi ₹15 + Lays ₹20)
  const histNormalU = calculateIndividualNormalBill(3500);
  const ordNormal = {
    orderId: 'SDW-DEMO-301',
    customerId: 'cust-a',
    customerName: 'Customer A',
    phone: '9876543210',
    address: 'Block B-204, North Hostel, Campus Zone 1',
    items: [makeItem(maggi, 1), makeItem(chips, 1)],
    productSubtotalPaise: 3500,
    totalWeightKg: 0.17,
    deliveryOption: 'normal',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: 'Instant (Normal)',
    fallbackPreference: 'auto_normal',
    orderStatus: 'Delivered',
    matchingStatus: 'not_applicable',
    matchId: null,
    matchedPartnerOrderRef: null,
    sharedRouteStatus: null,
    pricingTier: 'normal',
    deliveryFeePaise: histNormalU.deliveryFeePaise,
    handlingFeePaise: histNormalU.handlingFeePaise,
    smallCartFeePaise: histNormalU.smallCartFeePaise,
    discountPaise: 0,
    finalAmountPaise: histNormalU.finalAmountPaise,
    normalFinalAmountPaise: histNormalU.finalAmountPaise,
    savingsPaise: 0,
    isLockedForMatch: false,
    estimatedDeliveryText: 'Delivered via Normal Instant Delivery (Simulated)',
    riderLabel: 'Rider R-115 (Simulated)',
    statusHistory: [
      { status: 'Order Placed', note: 'Normal individual delivery selected', timestamp: new Date(now - 4200000) },
      { status: 'Delivered', note: 'Delivered individually (Simulated)', timestamp: new Date(now - 2600000) },
    ],
    isSeededDemo: true,
    createdAt: new Date(now - 4200000),
  };

  const match1 = {
    matchId: 'MATCH-DEMO-1',
    orderAId: 'SDW-DEMO-101',
    orderBId: 'SDW-DEMO-102',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: '12 PM – 2 PM',
    combinedProductValuePaise: 9900,
    conditions: [],
    sharedRouteStatus: 'Completed',
    appliedPricingTier: 'shared_15',
    combinedDeliveryFeePaise: 1500,
    normalCombinedDeliveryCostPaise: 12000,
    totalSavingsPaise: 10500,
    riderLabel: 'Rider R-102 (Simulated)',
    routeSummary: 'Store A → Campus Zone 1 (Stop 1: SDW-DEMO-101 • Stop 2: SDW-DEMO-102)',
    matchedAt: new Date(now - 6600000),
  };

  const match2 = {
    matchId: 'MATCH-DEMO-2',
    orderAId: 'SDW-DEMO-201',
    orderBId: 'SDW-DEMO-202',
    deliveryZone: 'Campus Zone 1',
    fulfilmentStore: 'Store A',
    deliveryWindow: '2 PM – 4 PM',
    combinedProductValuePaise: 16000,
    conditions: [],
    sharedRouteStatus: 'Completed',
    appliedPricingTier: 'free_delivery',
    combinedDeliveryFeePaise: 0,
    normalCombinedDeliveryCostPaise: 9000,
    totalSavingsPaise: 9000,
    riderLabel: 'Rider R-108 (Simulated)',
    routeSummary: 'Store A → Campus Zone 1 (Stop 1: SDW-DEMO-201 • Stop 2: SDW-DEMO-202)',
    matchedAt: new Date(now - 5000000),
  };

  if (mode === 'mongodb') {
    await Order.insertMany([ordA1, ordB1, ordA2, ordB2, ordNormal]);
    await Match.insertMany([match1, match2]);
  } else {
    const mem = getMemoryStore();
    [ordA1, ordB1, ordA2, ordB2, ordNormal].forEach((o) => mem.orders.set(o.orderId, o));
    [match1, match2].forEach((m) => mem.matches.set(m.matchId, m));
  }
}

/* ==================== PRODUCTS ==================== */

export async function listProducts({ search = '', category = '', sort = 'featured' } = {}) {
  await ensureInitialized();
  let items;
  if (getDBMode() === 'mongodb') {
    const filter = { availability: true };
    if (category && category !== 'All') filter.category = category;
    if (search) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { category: rx }, { tags: rx }];
    }
    items = (await Product.find(filter).lean()).map(stripMongoDoc);
  } else {
    items = Array.from(getMemoryStore().products.values()).filter((p) => p.availability);
    if (category && category !== 'All') {
      items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (search) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
  }

  if (sort === 'price_asc') items.sort((a, b) => a.pricePaise - b.pricePaise);
  else if (sort === 'price_desc') items.sort((a, b) => b.pricePaise - a.pricePaise);
  else if (sort === 'rating') items.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  return items;
}

export async function getProductById(productId) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return stripMongoDoc(await Product.findOne({ productId }).lean());
  }
  return getMemoryStore().products.get(productId) || null;
}

/* ==================== CUSTOMERS ==================== */

export async function listCustomers() {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return (await User.find({}).sort({ userId: 1 }).lean()).map(stripMongoDoc);
  }
  return Array.from(getMemoryStore().users.values()).sort((a, b) => a.userId.localeCompare(b.userId));
}

export async function getCustomerById(customerId) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return stripMongoDoc(await User.findOne({ userId: customerId }).lean());
  }
  return getMemoryStore().users.get(customerId) || null;
}

/* ==================== CARTS ==================== */

export async function getCart(customerId) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    let cart = await Cart.findOne({ customerId }).lean();
    if (!cart) {
      cart = await Cart.create({
        cartId: `cart-${customerId}`,
        customerId,
        items: [],
        subtotalPaise: 0,
        totalQuantity: 0,
        totalWeightKg: 0,
      });
    }
    return stripMongoDoc(cart);
  }
  const mem = getMemoryStore();
  if (!mem.carts.has(customerId)) {
    mem.carts.set(customerId, {
      cartId: `cart-${customerId}`,
      customerId,
      items: [],
      subtotalPaise: 0,
      totalQuantity: 0,
      totalWeightKg: 0,
      updatedAt: new Date().toISOString(),
    });
  }
  return { ...mem.carts.get(customerId), items: mem.carts.get(customerId).items.map((i) => ({ ...i })) };
}

async function saveCartItems(customerId, rawItems) {
  const products = await listProducts({});
  const productMap = new Map(products.map((p) => [p.productId, p]));
  const computed = buildCartItems(rawItems, productMap);

  if (getDBMode() === 'mongodb') {
    const updated = await Cart.findOneAndUpdate(
      { customerId },
      { $set: { cartId: `cart-${customerId}`, customerId, ...computed } },
      { upsert: true, new: true }
    ).lean();
    return stripMongoDoc(updated);
  }
  const mem = getMemoryStore();
  const next = {
    cartId: `cart-${customerId}`,
    customerId,
    ...computed,
    updatedAt: new Date().toISOString(),
  };
  mem.carts.set(customerId, next);
  return { ...next, items: next.items.map((i) => ({ ...i })) };
}

export async function addCartItem(customerId, productId, quantity = 1) {
  const prod = await getProductById(productId);
  if (!prod) return null;
  const cart = await getCart(customerId);
  const existing = cart.items.find((i) => i.productId === productId);
  const rawItems = cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity }));
  if (existing) {
    const target = rawItems.find((i) => i.productId === productId);
    target.quantity = Math.min(50, target.quantity + Math.max(1, Number(quantity) || 1));
  } else {
    rawItems.push({ productId, quantity: Math.max(1, Math.min(50, Number(quantity) || 1)) });
  }
  return saveCartItems(customerId, rawItems);
}

export async function updateCartItemQty(customerId, productId, quantity) {
  const cart = await getCart(customerId);
  const qty = Math.round(Number(quantity));
  let rawItems = cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity }));
  if (qty <= 0) {
    rawItems = rawItems.filter((i) => i.productId !== productId);
  } else {
    const target = rawItems.find((i) => i.productId === productId);
    if (!target) return null;
    target.quantity = Math.min(50, qty);
  }
  return saveCartItems(customerId, rawItems);
}

export async function removeCartItem(customerId, productId) {
  const cart = await getCart(customerId);
  const rawItems = cart.items
    .filter((i) => i.productId !== productId)
    .map((i) => ({ productId: i.productId, quantity: i.quantity }));
  return saveCartItems(customerId, rawItems);
}

export async function clearCart(customerId) {
  return saveCartItems(customerId, []);
}

export async function resetDemoState() {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    await Order.deleteMany({});
    await Match.deleteMany({});
    await Cart.deleteMany({});
    const products = await Product.find({}).lean();
    const productMap = new Map(products.map((p) => [p.productId, p]));
    for (const cust of SEED_CUSTOMERS) {
      const computed = buildCartItems(SEED_INITIAL_CARTS[cust.userId] || [], productMap);
      await Cart.create({ cartId: `cart-${cust.userId}`, customerId: cust.userId, ...computed });
    }
    await seedInitialDemoOrdersIfEmpty('mongodb', productMap);
    return;
  }

  const mem = getMemoryStore();
  mem.orders.clear();
  mem.matches.clear();
  mem.lockSet.clear();
  for (const cust of SEED_CUSTOMERS) {
    const computed = buildCartItems(SEED_INITIAL_CARTS[cust.userId] || [], mem.products);
    mem.carts.set(cust.userId, {
      cartId: `cart-${cust.userId}`,
      customerId: cust.userId,
      ...computed,
      updatedAt: new Date().toISOString(),
    });
  }
  await seedInitialDemoOrdersIfEmpty('memory', mem.products);
}

/* ==================== ORDERS ==================== */

export async function createOrder(orderData) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    const created = await Order.create(orderData);
    return stripMongoDoc(created);
  }
  const saved = { ...orderData, createdAt: new Date(), updatedAt: new Date() };
  getMemoryStore().orders.set(saved.orderId, saved);
  return { ...saved };
}

export async function getOrderById(orderId) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return stripMongoDoc(await Order.findOne({ orderId }).lean());
  }
  const o = getMemoryStore().orders.get(orderId);
  return o ? { ...o } : null;
}

export async function listOrdersByCustomer(customerId) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return (await Order.find({ customerId }).sort({ createdAt: -1 }).lean()).map(stripMongoDoc);
  }
  return Array.from(getMemoryStore().orders.values())
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((o) => ({ ...o }));
}

export async function listAllOrders() {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return (await Order.find({}).sort({ createdAt: -1 }).lean()).map(stripMongoDoc);
  }
  return Array.from(getMemoryStore().orders.values())
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((o) => ({ ...o }));
}

export async function listPendingMatchableOrders(excludeOrderId = null) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    const filter = {
      deliveryOption: 'smart_window',
      matchingStatus: 'searching',
      isLockedForMatch: false,
    };
    if (excludeOrderId) filter.orderId = { $ne: excludeOrderId };
    return (await Order.find(filter).sort({ createdAt: 1 }).lean()).map(stripMongoDoc);
  }
  return Array.from(getMemoryStore().orders.values())
    .filter(
      (o) =>
        o.deliveryOption === 'smart_window' &&
        o.matchingStatus === 'searching' &&
        !o.isLockedForMatch &&
        (!excludeOrderId || o.orderId !== excludeOrderId)
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((o) => ({ ...o }));
}

export async function updateOrder(orderId, patch) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return stripMongoDoc(
      await Order.findOneAndUpdate({ orderId }, { $set: patch }, { new: true }).lean()
    );
  }
  const mem = getMemoryStore();
  const existing = mem.orders.get(orderId);
  if (!existing) return null;
  const updated = { ...existing, ...patch, updatedAt: new Date() };
  mem.orders.set(orderId, updated);
  return { ...updated };
}

/**
 * Atomic duplicate-match guard.
 * Locks both order IDs so concurrent matching requests can never pair an order twice.
 */
export async function acquireMatchLock(orderAId, orderBId) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    const lockedA = await Order.findOneAndUpdate(
      { orderId: orderAId, isLockedForMatch: false, matchingStatus: 'searching' },
      { $set: { isLockedForMatch: true } },
      { new: true }
    );
    if (!lockedA) return false;

    const lockedB = await Order.findOneAndUpdate(
      { orderId: orderBId, isLockedForMatch: false, matchingStatus: 'searching' },
      { $set: { isLockedForMatch: true } },
      { new: true }
    );
    if (!lockedB) {
      // Roll back lock A
      await Order.updateOne({ orderId: orderAId }, { $set: { isLockedForMatch: false } });
      return false;
    }
    return true;
  }

  const mem = getMemoryStore();
  const oA = mem.orders.get(orderAId);
  const oB = mem.orders.get(orderBId);
  if (
    !oA ||
    !oB ||
    mem.lockSet.has(orderAId) ||
    mem.lockSet.has(orderBId) ||
    oA.isLockedForMatch ||
    oB.isLockedForMatch ||
    oA.matchingStatus !== 'searching' ||
    oB.matchingStatus !== 'searching'
  ) {
    return false;
  }
  mem.lockSet.add(orderAId);
  mem.lockSet.add(orderBId);
  oA.isLockedForMatch = true;
  oB.isLockedForMatch = true;
  return true;
}

export async function releaseMatchLock(orderAId, orderBId) {
  if (getDBMode() === 'mongodb') {
    await Order.updateMany(
      { orderId: { $in: [orderAId, orderBId] } },
      { $set: { isLockedForMatch: false } }
    );
    return;
  }
  const mem = getMemoryStore();
  mem.lockSet.delete(orderAId);
  mem.lockSet.delete(orderBId);
  const oA = mem.orders.get(orderAId);
  const oB = mem.orders.get(orderBId);
  if (oA && oA.matchingStatus === 'searching') oA.isLockedForMatch = false;
  if (oB && oB.matchingStatus === 'searching') oB.isLockedForMatch = false;
}

/* ==================== MATCHES ==================== */

export async function createMatch(matchData) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    const created = await Match.create(matchData);
    return stripMongoDoc(created);
  }
  const saved = { ...matchData, matchedAt: matchData.matchedAt || new Date() };
  getMemoryStore().matches.set(saved.matchId, saved);
  return { ...saved };
}

export async function getMatchById(matchId) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return stripMongoDoc(await Match.findOne({ matchId }).lean());
  }
  const m = getMemoryStore().matches.get(matchId);
  return m ? { ...m } : null;
}

export async function listMatches() {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return (await Match.find({}).sort({ matchedAt: -1 }).lean()).map(stripMongoDoc);
  }
  return Array.from(getMemoryStore().matches.values())
    .sort((a, b) => new Date(b.matchedAt) - new Date(a.matchedAt))
    .map((m) => ({ ...m }));
}

export async function updateMatch(matchId, patch) {
  await ensureInitialized();
  if (getDBMode() === 'mongodb') {
    return stripMongoDoc(
      await Match.findOneAndUpdate({ matchId }, { $set: patch }, { new: true }).lean()
    );
  }
  const mem = getMemoryStore();
  const existing = mem.matches.get(matchId);
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  mem.matches.set(matchId, updated);
  return { ...updated };
}
