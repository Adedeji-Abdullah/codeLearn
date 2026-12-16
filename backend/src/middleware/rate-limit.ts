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

/** Stricter limit for endpoints that talk to Paystack. */
export const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: skipInTests,
  message: { error: { message: "Too many payment attempts, please wait a minute.", code: "RATE_LIMITED" } },
});
