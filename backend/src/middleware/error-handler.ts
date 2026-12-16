/**
 * The LAST middleware in the app. Any error thrown in a route ends up here.
 *
 * Express 5 automatically forwards errors from async route handlers, so routes
 * can simply `throw` - no try/catch needed.
 *
 * SECURITY: unexpected errors are logged in full on the server but the client
 * only ever sees "Something went wrong" - stack traces can reveal internals.
 */
import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { AppError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

interface ErrorBody {
  error: { message: string; code?: string; details?: unknown };
}

export function notFoundHandler(_req: Request, res: Response<ErrorBody>) {
  res.status(404).json({ error: { message: "Route not found", code: "NOT_FOUND" } });
}

export function errorHandler(err: unknown, req: Request, res: Response<ErrorBody>, _next: NextFunction) {
  // Our own "expected" errors.
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: { message: err.message, code: err.code } });
  }

  // Invalid input (from `parse()`): tell the client which fields are wrong.
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        message: "Some of the information you sent is invalid",
        code: "VALIDATION_ERROR",
        details: err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
    });
  }

  // Mongoose schema validation / bad id format.
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: { message: "Invalid data", code: "VALIDATION_ERROR" } });
  }

  // Unique index violated (e.g. a slug that already exists).
  if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
    return res.status(409).json({ error: { message: "That already exists", code: "DUPLICATE" } });
  }

  // Errors raised by express.json() (bad JSON, body too big).
  if (typeof err === "object" && err !== null && "type" in err) {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: { message: "Malformed JSON body", code: "BAD_JSON" } });
    }
    if (err.type === "entity.too.large") {
      return res.status(413).json({ error: { message: "Request body is too large", code: "TOO_LARGE" } });
    }
  }

  // Anything else is a bug or an outage.
  logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled error");
  return res.status(500).json({ error: { message: "Something went wrong. Please try again.", code: "INTERNAL" } });
}
