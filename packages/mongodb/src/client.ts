import mongoose from "mongoose";

let connectionPromise: Promise<typeof mongoose> | null = null;

export function getMongoUri(): string {
  return process.env.MONGODB_URI ?? "mongodb://localhost:27017/greenci";
}

export async function connectMongo(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  connectionPromise ??= mongoose.connect(getMongoUri(), {
    serverSelectionTimeoutMS: 5000,
  });

  return connectionPromise;
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect();
  connectionPromise = null;
}
