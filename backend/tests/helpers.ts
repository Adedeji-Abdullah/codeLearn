/**
 * Test helpers: start an in-memory MongoDB, build the app, and sign users up.
 */
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import type { Express } from "express";
import { createAuth } from "../src/lib/auth.js";
import { createApp } from "../src/app.js";
import { User } from "../src/models/index.js";

export const ORIGIN = "http://localhost:3000";

let mongo: MongoMemoryServer;

export async function startTestApp(): Promise<Express> {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("codelearn-test"));
  await mongoose.connection.syncIndexes();
  return createApp(createAuth(mongoose.connection.db!));
}

export async function stopTestApp() {
  await mongoose.disconnect();
  await mongo?.stop();
}

/** Signs up a new user and returns a supertest "agent" that keeps their session cookie. */
export async function signUp(app: Express, opts: { email: string; name?: string; admin?: boolean }) {
  const agent = request.agent(app);
  const response = await agent
    .post("/api/auth/sign-up/email")
    .set("Origin", ORIGIN)
    .send({ email: opts.email, password: "correct-horse-battery", name: opts.name ?? "Test Learner" });
  if (response.status !== 200) throw new Error(`sign-up failed: ${response.status} ${response.text}`);

  if (opts.admin) {
    await User.updateOne({ email: opts.email }, { $set: { role: "admin" } });
  }
  return agent;
}
