/**
 * Teaches TypeScript about the extra property we put on every request.
 * After `loadSession` runs, `req.auth` holds the signed-in user (or is undefined).
 */
import type { AuthSession } from "../middleware/auth.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthSession;
      /** The exact bytes of the request body. Only set for the Paystack webhook. */
      rawBody?: Buffer;
    }
  }
}

export {};
