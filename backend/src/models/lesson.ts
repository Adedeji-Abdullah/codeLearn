/**
 * Lesson = one unit of learning inside a module: an optional YouTube video plus
 * rich text notes.
 */
import { Schema, model, type Types } from "mongoose";

export interface LessonDoc {
  _id: Types.ObjectId;
  course: Types.ObjectId;
  module: Types.ObjectId;
  title: string;
  /** Lesson notes from the rich text editor. Sanitized HTML. */
  content: string;
  /** Validated 11-character YouTube video ID (NOT a full URL). See lib/youtube.ts. */
  youtubeVideoId: string | null;
  durationMinutes: number;
  position: number;
  /** Free preview lessons can be watched before buying the course. */
  isFreePreview: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const lessonSchema = new Schema<LessonDoc>(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    module: { type: Schema.Types.ObjectId, ref: "CourseModule", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    content: { type: String, default: "" },
    youtubeVideoId: { type: String, default: null, match: /^[A-Za-z0-9_-]{11}$/ },
    durationMinutes: { type: Number, default: 0, min: 0 },
    position: { type: Number, required: true, min: 0 },
    isFreePreview: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Lesson = model<LessonDoc>("Lesson", lessonSchema);
