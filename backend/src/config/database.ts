import mongoose from 'mongoose';

/**
 * Establishes a connection to MongoDB using Mongoose.
 */
export async function connectDatabase(uri: string): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  return mongoose.connect(uri);
}

/**
 * Closes the active MongoDB connection gracefully.
 */
export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
