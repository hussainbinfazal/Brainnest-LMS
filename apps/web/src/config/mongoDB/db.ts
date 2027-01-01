import { logger } from "@repo/shared/server";
import mongoose from "mongoose";

/**
 * MongoDB connection string from environment variables.
 *
 * @throws {Error} If MONGODB_URI is not defined in environment
 */
const MONGODB_URI = process.env.MONGODB_URI as string;

if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGODB_URI environment variable in environment variables"
  );
}

/**
 * Global cache for MongoDB connection to prevent multiple connections
 * in development (hot reload) and serverless environments.
 *
 * @see https://mongoosejs.com/docs/connections.html#multiple_connections
 */
declare global {
  var mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

/**
 * Initialize or retrieve the cached connection object.
 *
 * Uses globalThis (via global) to persist the cache across hot reloads
 * in development and function invocations in serverless environments.
 */
let cached = global.mongooseCache;
if (!cached) {
  cached = global.mongooseCache = {
    // setting node global mongoose object to null
    conn: null,
    promise: null,
  };
}

/**
 * Connects to MongoDB with connection caching.
 *
 * This function:
 * - Returns the existing connection if already established
 * - Creates a new connection promise if none exists
 * - Caches the connection for reuse across requests
 * - Uses connection pooling (maxPoolSize: 10)
 * - Disables buffering for fail-fast behavior
 *
 * @returns Promise resolving to the Mongoose connection
 *
 * @example
 * // In an API route or server component
 * await connectDB();
 * const courses = await Course.find({ status: 'published' });
 *
 * @example
 * // In a serverless function
 * export default async function handler(req, res) {
 *   await connectDB();
 *   // ... handle request
 * }
 *
 * @throws {Error} If connection fails (logged and re-thrown)
 */
export const connectDB = async () => {
  try {
    // Return existing connection if available
    if (cached!.conn) {
      return cached!.conn;
    }

    // Create connection promise if one doesn't exist
    if (!cached!.promise) {
      cached!.promise = mongoose.connect(MONGODB_URI, {
        bufferCommands: false, // Fail fast if not connected
        maxPoolSize: 10, // Limit concurrent connections
      });
    }

    // Wait for connection and cache it
    cached!.conn = await cached!.promise;

    logger.info({ host: cached.conn.connection.host }, "MongoDB Connected");
    return cached!.conn;
  } catch (error: any) {
    logger.error(error, "Database connection failed");
    throw error;
  }
};