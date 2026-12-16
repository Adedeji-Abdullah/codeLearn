/**
 * Small helpers for writing MongoDB queries.
 *
 * IMPORTANT - read this once:
 * In config/db.ts we turned on Mongoose's `sanitizeFilter`. It protects us from
 * NoSQL injection by neutralising any `$operator` found inside a query filter.
 * The side effect: when WE intentionally use an operator like `$in` or `$ne`,
 * we must mark that part of the filter as safe with `trusted(...)`:
 *
 *   Lesson.find({ _id: trusted({ $in: ids }) })        ✅ works
 *   Lesson.find({ _id: { $in: ids } })                 ❌ silently matches nothing
 *
 * Only ever wrap values YOU wrote - never wrap raw user input.
 */
import mongoose, { Types } from "mongoose";

export const trusted = <T>(filter: T): T => mongoose.trusted(filter) as T;

/** Converts a string id (already validated by zod) into an ObjectId. */
export const toObjectId = (id: string | Types.ObjectId): Types.ObjectId =>
  typeof id === "string" ? new Types.ObjectId(id) : id;

/** Escapes text so it can be used safely inside a RegExp (for search boxes). */
export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
