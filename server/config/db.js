import mongoose from 'mongoose';

let cached = globalThis.__sdwMongoose;
if (!cached) {
  cached = globalThis.__sdwMongoose = { conn: null, promise: null, mode: 'memory' };
}

/**
 * Connects to MongoDB Atlas with serverless-safe connection caching.
 * If MONGODB_URI is not configured (and REQUIRE_MONGODB !== 'true'), returns
 * `{ connected: false, mode: 'memory' }` so local/offline prototypes work
 * seamlessly with the in-memory repository fallback.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const requireMongo = process.env.REQUIRE_MONGODB === 'true';

  if (!uri) {
    if (requireMongo) {
      throw new Error('MONGODB_URI is required when REQUIRE_MONGODB=true.');
    }
    cached.mode = 'memory';
    return { connected: false, mode: 'memory' };
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return { connected: true, mode: 'mongodb', conn: cached.conn };
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        dbName: process.env.MONGODB_DB_NAME || 'smart_delivery_window',
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((m) => m);
  }

  try {
    cached.conn = await cached.promise;
    cached.mode = 'mongodb';
    return { connected: true, mode: 'mongodb', conn: cached.conn };
  } catch (err) {
    cached.promise = null;
    if (requireMongo) {
      throw err;
    }
    console.error('[DB] Detailed MongoDB error:', {
  name: err.name,
  message: err.message,
  cause: err.cause?.message,
  servers: err.reason?.servers
    ? [...err.reason.servers.entries()].map(([address, server]) => ({
        address,
        error: server.error?.message
      }))
    : undefined
});
    cached.mode = 'memory';
    return { connected: false, mode: 'memory', error: err.message };
  }
}

export function getDBMode() {
  return mongoose.connection.readyState === 1 ? 'mongodb' : 'memory';
}
