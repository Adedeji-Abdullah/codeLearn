/**
 * A small error class for "expected" errors: things like "course not found" or
 * "you must buy this course first". Throw it from any route or service:
 *
 *   throw new AppError(404, "Course not found");
 *
 * The global error handler (middleware/error-handler.ts) turns it into a clean
 * JSON response: { "error": { "message": "Course not found" } } with status 404.
 *
 * Any OTHER error (a bug, a database outage...) becomes a generic 500 so we never
 * leak internal details to the client.
 */
export class AppError extends Error {
  constructor(
    /** HTTP status code, e.g. 400, 401, 403, 404, 409 */
    public readonly statusCode: number,
    message: string,
    /** Optional machine-readable code the frontend can switch on, e.g. "NOT_ENROLLED" */
    public readonly code?: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

// Shortcuts so routes read nicely: throw notFound("Lesson not found")
export const badRequest = (message: string, code?: string) => new AppError(400, message, code);
export const unauthorized = (message = "You need to sign in first") => new AppError(401, message, "UNAUTHORIZED");
export const forbidden = (message = "You are not allowed to do this", code = "FORBIDDEN") => new AppError(403, message, code);
export const notFound = (message = "Not found") => new AppError(404, message, "NOT_FOUND");
export const conflict = (message: string, code = "CONFLICT") => new AppError(409, message, code);
