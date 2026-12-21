import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    category: { type: String, required: true, index: true },
    unit: { type: String, required: true, trim: true },
    pricePaise: { type: Number, required: true, min: 100 },
    price: { type: Number, required: true, min: 1 },
    mrp: { type: Number, required: false },
    description: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true },
    availability: { type: Boolean, default: true, index: true },
    weightKg: { type: Number, default: 0.4 },
    tags: { type: [String], default: [] },
    rating: { type: Number, default: 4.5, min: 1, max: 5 },
    featuredGroup: {
      type: String,
      enum: ['popular', 'recommended', 'recent', 'standard'],
      default: 'standard',
    },
  },
  { timestamps: true }
);

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
