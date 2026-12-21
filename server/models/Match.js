import mongoose from 'mongoose';

const conditionCheckSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    passed: { type: Boolean, required: true },
    expected: { type: String, required: true },
    actual: { type: String, required: true },
    detail: { type: String, required: true },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, unique: true, index: true },
    orderAId: { type: String, required: true, index: true },
    orderBId: { type: String, required: true, index: true },
    deliveryZone: { type: String, required: true },
    fulfilmentStore: { type: String, required: true },
    deliveryWindow: { type: String, required: true },
    combinedProductValuePaise: { type: Number, required: true },
    conditions: { type: [conditionCheckSchema], default: [] },
    sharedRouteStatus: {
      type: String,
      enum: ['Scheduled Shared Route', 'Rider Assigned', 'Out for Shared Delivery', 'Completed'],
      default: 'Scheduled Shared Route',
    },
    appliedPricingTier: {
      type: String,
      enum: ['shared_15', 'free_delivery'],
      required: true,
    },
    combinedDeliveryFeePaise: { type: Number, required: true },
    normalCombinedDeliveryCostPaise: { type: Number, required: true },
    totalSavingsPaise: { type: Number, required: true },
    riderLabel: { type: String, default: 'Rider R-104 (Simulated)' },
    routeSummary: { type: String, default: '' },
    matchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent the same pair of orders from ever being matched twice
matchSchema.index({ orderAId: 1, orderBId: 1 }, { unique: true });

export const Match = mongoose.models.Match || mongoose.model('Match', matchSchema);
