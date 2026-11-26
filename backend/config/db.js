import mongoose from 'mongoose';

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri || !uri.trim()) {
    throw new Error('MONGO_URI is not set. Add it to backend/.env before starting the server.');
  }

  const conn = await mongoose.connect(uri.trim());
  return conn;
}
