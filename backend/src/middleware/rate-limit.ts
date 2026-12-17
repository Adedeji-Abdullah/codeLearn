/**
 * Rate limiting: caps how many requests one IP address can make in a time window.
 * Protects against brute-force attacks and people hammering the API.
 *
 * NOTE: limits are stored in memory, which is fine for a single server. If you
 * run several servers, plug in a shared store (e.g. rate-limit-redis).
 */
import { rateLimit } from "express-rate-limit";

const skipInTests = () => process.env.NODE_ENV === "test";

/** General limit for the whole API. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: skipInTests,
  message: { error: { message: "Too many requests, please slow down.", code: "RATE_LIMITED" } },
});

export const accessCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: skipInTests,
  message: { error: { message: "Too many access-code attempts, please wait before trying again.", code: "RATE_LIMITED" } },
});
