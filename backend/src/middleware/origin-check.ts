/**
 * CSRF protection for our own API routes.
 *
 * The problem: our API uses a session COOKIE. Browsers attach cookies
 * automatically, so a malicious website could make your browser send
 * "POST /api/..." to us while you're signed in. That's a Cross-Site Request
 * Forgery (CSRF) attack.
 *
 * The fix: browsers always tell us where a request came from (the `Origin` and
 * `Sec-Fetch-Site` headers), and websites cannot fake them. For any request that
 * CHANGES data (POST, PUT, PATCH, DELETE) and carries a cookie, we require the
 * origin to be one of our own frontends.
 *
 * (better-auth already does the same check for /api/auth/* routes.)
 */
import type { NextFunction, Request, Response } from "express";
import { forbidden } from "../lib/errors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function createOriginCheck(allowedOrigins: string[]) {
  const allowed = new Set(allowedOrigins);

  return function originCheck(req: Request, _res: Response, next: NextFunction) {
    if (SAFE_METHODS.has(req.method)) return next();
    // Requests without cookies can't ride on a victim's session, so they're not a CSRF risk.
    if (!req.headers.cookie) return next();

    if (req.headers["sec-fetch-site"] === "cross-site") {
      throw forbidden("Cross-site request blocked", "CSRF_BLOCKED");
    }

    const origin = req.headers.origin;
    if (!origin || !allowed.has(origin)) {
      throw forbidden("Request origin is not allowed", "CSRF_BLOCKED");
    }
    next();
  };
}
