/**
 * Builds the Express application: security middleware, then routes, then error
 * handling. ORDER MATTERS in Express - requests flow top to bottom.
 *
 * This file only BUILDS the app; index.ts connects to the database and starts
 * listening. Keeping them apart lets the tests create an app without a real port.
 */
import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { toNodeHandler } from "better-auth/node";
import { allowedOrigins, env } from "./config/env.js";
import type { Auth } from "./lib/auth.js";
import { logger } from "./lib/logger.js";
import { createLoadSession } from "./middleware/auth.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { createOriginCheck } from "./middleware/origin-check.js";
import { apiLimiter } from "./middleware/rate-limit.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { certificateRouter } from "./modules/certificates/certificate.routes.js";
import { courseRouter } from "./modules/courses/course.routes.js";
import { paymentRouter, paystackWebhookHandler } from "./modules/payments/payment.routes.js";
import { progressRouter } from "./modules/progress/progress.routes.js";
import { meRouter } from "./modules/users/me.routes.js";

export function createApp(auth: Auth): Express {
  const app = express();

  // When running behind a proxy (Render, Nginx...), trust it to tell us the real
  // client IP. Without this, rate limiting would treat ALL users as one IP.
  app.set("trust proxy", env.TRUST_PROXY_HOPS);

  // ── 1. Security headers ────────────────────────────────────────────────────
  // helmet sets headers like X-Content-Type-Options, Strict-Transport-Security,
  // and removes "X-Powered-By: Express". This is a JSON API so we lock down CSP.
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } }));

  // ── 2. CORS: which websites may call this API from the browser ────────────
  // `credentials: true` lets the browser send the session cookie.
  app.use(cors({ origin: allowedOrigins, credentials: true }));

  // ── 3. Request logging ─────────────────────────────────────────────────────
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === "/api/health" } }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // ── 4. Paystack webhook (needs the RAW body to check the signature) ───────
  app.post(
    "/api/payments/webhook",
    express.raw({ type: "application/json", limit: "1mb" }),
    (req, _res, next) => {
      req.rawBody = Buffer.isBuffer(req.body) ? req.body : undefined;
      next();
    },
    paystackWebhookHandler,
  );

  // ── 5. better-auth routes (/api/auth/*) ────────────────────────────────────
  // Must be mounted BEFORE express.json(): better-auth reads the body itself.
  app.all("/api/auth/*splat", toNodeHandler(auth));

  // ── 6. Everything else ─────────────────────────────────────────────────────
  app.use(express.json({ limit: "1mb" }));
  app.use("/api", apiLimiter);
  app.use("/api", createOriginCheck(allowedOrigins)); // CSRF protection
  app.use("/api", createLoadSession(auth)); // sets req.auth if signed in

  app.use("/api/courses", courseRouter);
  app.use("/api/lessons", progressRouter);
  app.use("/api/certificates", certificateRouter);
  app.use("/api/payments", paymentRouter);
  app.use("/api/me", meRouter);
  app.use("/api/admin", adminRouter);

  // ── 7. Not found + error handler (always last) ─────────────────────────────
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
