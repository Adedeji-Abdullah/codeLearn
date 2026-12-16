/**
 * Authentication middleware for OUR routes (not better-auth's own routes).
 *
 *   loadSession  - runs on every /api request. If the browser sent a valid session
 *                  cookie, it puts the user on `req.auth`. Never blocks a request.
 *   requireAuth  - put on routes that need a signed-in user. Responds 401 otherwise.
 *   requireAdmin - put on admin routes. Responds 403 for non-admins.
 *
 * Example:
 *   router.get("/me/courses", requireAuth, handler)
 *   router.post("/admin/courses", requireAuth, requireAdmin, handler)
 */
import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import type { Auth } from "../lib/auth.js";
import { forbidden, unauthorized } from "../lib/errors.js";

/** The shape of a session, inferred from our better-auth config (includes `user.role`). */
export type AuthSession = Auth["$Infer"]["Session"];
export type AuthUser = AuthSession["user"];

export function createLoadSession(auth: Auth) {
  return async function loadSession(req: Request, _res: Response, next: NextFunction) {
    // No cookie = no session. Skip the database lookup entirely.
    if (!req.headers.cookie) return next();
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (session) req.auth = session;
    next();
  };
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) throw unauthorized();
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) throw unauthorized();
  if (req.auth.user.role !== "admin") throw forbidden("Only admins can do this");
  next();
}

/**
 * Returns the signed-in user. Use it inside handlers that sit behind `requireAuth`,
 * so TypeScript knows the user is definitely there.
 */
export function currentUser(req: Request): AuthUser {
  if (!req.auth) throw unauthorized();
  return req.auth.user;
}
