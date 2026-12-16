/**
 * Input validation helpers.
 *
 * RULE: never trust anything that comes from the browser. Every route describes
 * the exact shape it expects with a zod schema and parses the input through it.
 * Anything unexpected (wrong type, extra field, too long...) is rejected with 400.
 *
 * Example:
 *   const body = parse(createCourseSchema, req.body);   // body is now fully typed
 *   const { courseId } = parse(z.object({ courseId: objectId }), req.params);
 */
import { Types } from "mongoose";
import { z } from "zod";

export function parse<Schema extends z.ZodType>(schema: Schema, input: unknown): z.infer<Schema> {
  // Throws a ZodError on failure; the error handler turns that into a 400 response.
  return schema.parse(input);
}

/** A string that must be a valid MongoDB ObjectId (24 hex characters). */
export const objectId = z
  .string()
  .refine((value) => Types.ObjectId.isValid(value) && /^[a-f0-9]{24}$/i.test(value), "Invalid id");
