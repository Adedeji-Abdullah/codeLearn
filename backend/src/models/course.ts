/**
 * Course = the thing a learner buys. Example: "JavaScript Essentials".
 *
 *   Course  ──has many──▶  Module  ──has many──▶  Lesson
 *
 * Each course belongs to one programming `language` (e.g. "JavaScript"), which is
 * how the catalog and the Learning Studio group courses.
 */
import { Schema, model, type Types } from "mongoose";

export const COURSE_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];

export interface CourseDoc {
  _id: Types.ObjectId;
  title: string;
  /** URL-friendly unique name, e.g. "javascript-essentials". Used in links. */
  slug: string;
  /** Programming language / technology, e.g. "JavaScript", "Python". */
  language: string;
  /** One or two sentences shown on course cards. Plain text. */
  summary: string;
  /** Long description from the rich text editor. Sanitized HTML. */
  description: string;
  /** Validated YouTube playlist ID. Only returned to enrolled learners/admins. */
  youtubePlaylistId: string | null;
  level: CourseLevel;
  /** Price in the currency's SUBUNIT (kobo for NGN). 0 means the course is free. */
  price: number;
  currency: "NGN";
  /** Learners can only see published courses. Admins see everything. */
  isPublished: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<CourseDoc>(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    language: { type: String, required: true, trim: true, maxlength: 50, index: true },
    summary: { type: String, default: "", maxlength: 300 },
    description: { type: String, default: "" },
    youtubePlaylistId: { type: String, default: null, match: /^[A-Za-z0-9_-]{10,100}$/ },
    level: { type: String, enum: COURSE_LEVELS, default: "beginner" },
    price: { type: Number, required: true, min: 0, validate: Number.isInteger },
    currency: { type: String, enum: ["NGN"], default: "NGN" },
    isPublished: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  // `timestamps` adds and maintains createdAt / updatedAt for us.
  { timestamps: true },
);

export const Course = model<CourseDoc>("Course", courseSchema);
