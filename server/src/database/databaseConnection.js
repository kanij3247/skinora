import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      '[DB] MONGODB_URI is not set. Please add your MongoDB Atlas connection string to server/.env'
    );
  }

  // Log masked URI for safety
  const masked = uri.replace(/:([^@/]+)@/, ':****@');
  console.log(`[DB] Connecting to: ${masked}`);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,  // 10s — Atlas cold-start tolerance
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    });

    mongoose.connection.on('error', (err) => {
      console.error('[DB] Mongoose connection error:', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] Mongoose disconnected.');
    });

    const dbName = mongoose.connection.db?.databaseName ?? 'skinora';
    console.log(`[DB] ✅ Connected to MongoDB Atlas — database: "${dbName}"`);
    return { mode: 'atlas', uri: masked };
  } catch (err) {
    console.error('[DB] ❌ Could not connect to MongoDB Atlas:', err.message);
    console.error('[DB] Check your MONGODB_URI, Atlas IP whitelist (0.0.0.0/0), and credentials.');
    throw err;
  }
}

export async function closeDB() {
  await mongoose.disconnect();
  console.log('[DB] Disconnected.');
}
