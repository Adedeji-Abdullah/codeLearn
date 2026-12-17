/**
 * Database connection (MongoDB via Mongoose).
 *
 * Mongoose gives us "models" (schemas + helper methods) for our own data:
 * courses, lessons, enrollments... better-auth talks to the SAME database through
 * the native MongoDB driver, which we borrow from Mongoose's connection.
 */
import mongoose from "mongoose";
import { logger } from "../lib/logger.js";

// SECURITY: `sanitizeFilter` strips MongoDB operators (like `$gt` or `$where`)
// that a user might sneak into a query filter from request input. This blocks
// "NoSQL injection" attacks such as logging in with { password: { $ne: "" } }.
mongoose.set("sanitizeFilter", true);
// Only fields defined in a schema can be used in queries.
mongoose.set("strictQuery", true);

export async function connectDatabase(url: string): Promise<typeof mongoose> {
  const connection = await mongoose.connect(url, {
    // Fail fast instead of hanging forever if the database is unreachable.
    serverSelectionTimeoutMS: 10_000,
  });
  logger.info("Connected to MongoDB");
  return connection;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
