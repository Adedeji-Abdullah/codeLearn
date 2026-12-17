/**
 * Enrollment = "this user has access to this course".
 * Created after a redeemed access code (or instantly for free courses).
 */
import { Schema, model, type Types } from "mongoose";

export const ENROLLMENT_SOURCES = ["access_code", "payment", "free", "admin"] as const;

export interface EnrollmentDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  course: Types.ObjectId;
  source: (typeof ENROLLMENT_SOURCES)[number];
  /** The lesson the learner opened most recently - powers "continue where you left off". */
  lastLesson: Types.ObjectId | null;
  lastAccessedAt: Date | null;
  /** Set when every lesson is completed. */
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const enrollmentSchema = new Schema<EnrollmentDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    source: { type: String, enum: ENROLLMENT_SOURCES, required: true },
    lastLesson: { type: Schema.Types.ObjectId, ref: "Lesson", default: null },
    lastAccessedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// A user can only be enrolled in a course ONCE. The database enforces this, so
// even two requests arriving at the same moment can't double-enroll.
enrollmentSchema.index({ user: 1, course: 1 }, { unique: true });

export const Enrollment = model<EnrollmentDoc>("Enrollment", enrollmentSchema);
