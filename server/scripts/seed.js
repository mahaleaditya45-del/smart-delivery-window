import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB, getDBMode } from '../config/db.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Cart } from '../models/Cart.js';
import { SEED_PRODUCTS, SEED_CUSTOMERS, SEED_INITIAL_CARTS } from '../data/seedData.js';
import { resetDemoState } from '../services/dataStore.js';

async function seed() {
  await connectDB();
  if (getDBMode() !== 'mongodb') {
    console.log('MONGODB_URI not configured. Please set MONGODB_URI in .env to seed MongoDB Atlas.');
    process.exit(0);
  }

  console.log('Seeding products...');
  for (const prod of SEED_PRODUCTS) {
    await Product.findOneAndUpdate({ productId: prod.productId }, { $set: prod }, { upsert: true });
  }

  console.log('Seeding demo customers...');
  for (const cust of SEED_CUSTOMERS) {
    await User.findOneAndUpdate({ userId: cust.userId }, { $set: cust }, { upsert: true });
  }

  console.log('Resetting demo carts & initial historical matches...');
  await resetDemoState();

  const productCount = await Product.countDocuments();
  const userCount = await User.countDocuments();
  const cartCount = await Cart.countDocuments();
  console.log(`Seed complete! Products: ${productCount}, Customers: ${userCount}, Carts: ${cartCount}`);
  console.log(`Customer A initial cart items: ${SEED_INITIAL_CARTS['cust-a'].length} (₹45)`);
  console.log(`Customer B initial cart items: ${SEED_INITIAL_CARTS['cust-b'].length} (₹54)`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
