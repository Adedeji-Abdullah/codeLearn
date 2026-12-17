/**
 * Validation rules for everything an admin can send.
 *
 * `.strict()` rejects unknown fields, so nobody can sneak in e.g. `createdBy`.
 * For "update" schemas every field is optional (`.partial()`), so the admin can
 * change just one thing.
 */
import { z } from "zod";
import { COURSE_LEVELS } from "../../models/index.js";
import { extractYouTubeId, extractYouTubePlaylistId } from "../../lib/youtube.js";
import { objectId } from "../../middleware/validate.js";

/** Max size of rich-text HTML we accept (~200 KB) - plenty for lesson notes. */
const RICH_TEXT_MAX = 200_000;

export const courseInput = z
  .object({
    title: z.string().trim().min(3).max(150),
    language: z.string().trim().min(1).max(50),
    summary: z.string().trim().max(300).default(""),
    description: z.string().max(RICH_TEXT_MAX).default(""),
    youtubePlaylistUrl: z
      .string()
      .trim()
      .max(300)
      .transform((value, ctx) => {
        if (value === "") return null;
        const id = extractYouTubePlaylistId(value);
        if (!id) {
          ctx.addIssue({ code: "custom", message: "Enter a valid YouTube playlist URL" });
          return z.NEVER;
        }
        return id;
      })
      .default(""),
    level: z.enum(COURSE_LEVELS).default("beginner"),
    /**
     * Price in NAIRA as typed by the admin (e.g. 5000 or 4999.99). We convert it
     * to kobo in the route. Max ₦10,000,000.
     */
    priceNaira: z.number().min(0).max(10_000_000).multipleOf(0.01),
    isPublished: z.boolean().default(false),
  })
  .strict();

export const courseUpdate = courseInput.partial().strict();

export const moduleInput = z
  .object({
    title: z.string().trim().min(1).max(150),
    description: z.string().trim().max(500).default(""),
  })
  .strict();

export const moduleUpdate = moduleInput.partial().strict();

/** Accepts any YouTube link (or empty) and turns it into a bare video ID. */
const youtubeUrl = z
  .string()
  .trim()
  .max(300)
  .transform((value, ctx) => {
    if (value === "") return null;
    const id = extractYouTubeId(value);
    if (!id) {
      ctx.addIssue({ code: "custom", message: "Enter a valid YouTube video link" });
      return z.NEVER;
    }
    return id;
  });

export const lessonInput = z
  .object({
    title: z.string().trim().min(1).max(150),
    content: z.string().max(RICH_TEXT_MAX).default(""),
    youtubeUrl: youtubeUrl.default(""),
    durationMinutes: z.number().int().min(0).max(1000).default(0),
    isFreePreview: z.boolean().default(false),
  })
  .strict();

export const lessonUpdate = z
  .object({
    title: z.string().trim().min(1).max(150),
    content: z.string().max(RICH_TEXT_MAX),
    youtubeUrl,
    durationMinutes: z.number().int().min(0).max(1000),
    isFreePreview: z.boolean(),
    /** Move the lesson to another module of the same course. */
    moduleId: objectId,
  })
  .partial()
  .strict();

/** New order for modules/lessons: the full list of ids, in the order to display. */
export const reorderInput = z.object({ ids: z.array(objectId).min(1).max(500) }).strict();

export const grantAccessInput = z.object({ email: z.email().toLowerCase() }).strict();

export const issueAccessCodeInput = z
  .object({
    courseId: objectId,
    email: z.email().toLowerCase(),
  })
  .strict();

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
