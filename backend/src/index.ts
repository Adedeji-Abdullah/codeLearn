/**
 * Server entry point: `npm run dev` (development) or `npm start` (production).
 *
 * 1. Load + validate env vars   (config/env.ts exits with a helpful message if invalid)
 * 2. Connect to MongoDB
 * 3. Create better-auth + the Express app
 * 4. Start listening, and shut down cleanly on Ctrl+C / deploys
 */
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { createAuth } from "./lib/auth.js";
import { logger } from "./lib/logger.js";
import { createApp } from "./app.js";

async function main() {
  await connectDatabase(env.MONGO_URL);

  // better-auth uses the same MongoDB connection as Mongoose.
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB connection has no database selected - add a db name to MONGO_URL");

  const auth = createAuth(db);
  const app = createApp(auth);

  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 API listening on http://localhost:${env.PORT}`);
  });

  // Graceful shutdown: stop accepting requests, finish the current ones, close the DB.
  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    // If something hangs, force-exit after 10 seconds.
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error) => {
  logger.fatal({ err: error }, "Failed to start server");
  process.exit(1);
});
