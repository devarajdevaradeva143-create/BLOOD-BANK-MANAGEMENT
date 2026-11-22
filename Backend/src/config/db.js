import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB(uri = config.mongoUri, extraOptions = {}) {
  mongoose.set('strictQuery', true);
  // Serverless-safe: reuse existing connection (Vercel 10s limit ku must).
  // readyState 1 = connected, 2 = connecting (await it).
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (mongoose.connection.readyState === 2) {
    await new Promise((resolve, reject) => {
      mongoose.connection.once('connected', resolve);
      mongoose.connection.once('error', reject);
    });
    return mongoose.connection;
  }
  const conn = await mongoose.connect(uri, {
    // AWS Fargate tasks share a pool; raise MONGO_MAX_POOL_SIZE per task size.
    maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE || 10),
    serverSelectionTimeoutMS: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS || 5000),
    socketTimeoutMS: Number(process.env.MONGO_SOCKET_TIMEOUT_MS || 20000),
    family: 4,
    ...extraOptions,
  });
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

export default connectDB;
