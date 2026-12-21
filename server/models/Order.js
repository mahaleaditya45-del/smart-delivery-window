import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    unit: { type: String, default: '' },
    category: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    unitPricePaise: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotalPaise: { type: Number, required: true },
    weightKg: { type: Number, default: 0.4 },
  },
  { _id: false }
);

const statusEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    productSubtotalPaise: { type: Number, required: true, min: 0 },
    totalWeightKg: { type: Number, default: 0.5 },

    deliveryOption: {
      type: String,
      enum: ['normal', 'smart_window'],
      required: true,
      index: true,
    },
    deliveryZone: { type: String, required: true, index: true },
    fulfilmentStore: { type: String, required: true, index: true },
    deliveryWindow: { type: String, default: 'Instant (Normal)', index: true },
    fallbackPreference: {
      type: String,
      enum: ['auto_normal', 'manual_confirm'],
      default: 'manual_confirm',
    },

    orderStatus: { type: String, required: true, index: true },
    matchingStatus: {
      type: String,
      enum: ['not_applicable', 'searching', 'matched', 'unmatched', 'fallback_normal', 'cancelled'],
      default: 'not_applicable',
      index: true,
    },
    matchId: { type: String, default: null, index: true },
    matchedPartnerOrderRef: { type: String, default: null },
    sharedRouteStatus: { type: String, default: null },
    pricingTier: {
      type: String,
      enum: ['normal', 'shared_15', 'free_delivery'],
      default: 'normal',
    },

    // Charges in integer paise
    deliveryFeePaise: { type: Number, required: true },
    handlingFeePaise: { type: Number, required: true },
    smallCartFeePaise: { type: Number, required: true },
    discountPaise: { type: Number, default: 0 },
    finalAmountPaise: { type: Number, required: true },

    // Comparison against normal individual checkout
    normalFinalAmountPaise: { type: Number, required: true },
    savingsPaise: { type: Number, default: 0 },

    // Atomic locking guard against duplicate matches
    isLockedForMatch: { type: Boolean, default: false, index: true },
    estimatedDeliveryText: { type: String, default: '25–35 mins (Simulated)' },
    riderLabel: { type: String, default: null },
    failureReason: { type: String, default: null },
    statusHistory: { type: [statusEventSchema], default: [] },
    isSeededDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ matchingStatus: 1, deliveryZone: 1, fulfilmentStore: 1, deliveryWindow: 1 });

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
