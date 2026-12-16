/**
 * LessonProgress = "this user completed this lesson". One document per
 * (user, lesson). Course progress % = completed lessons / total lessons.
 */
import { Schema, model, type Types } from "mongoose";

export interface LessonProgressDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  course: Types.ObjectId;
  lesson: Types.ObjectId;
  completedAt: Date;
}

const lessonProgressSchema = new Schema<LessonProgressDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    completedAt: { type: Date, required: true, default: () => new Date() },
  },
  { versionKey: false },
);

lessonProgressSchema.index({ user: 1, lesson: 1 }, { unique: true });
// Speeds up "how many lessons of course X has user Y finished?"
lessonProgressSchema.index({ user: 1, course: 1 });
// Speeds up the weekly activity chart on the dashboard.
lessonProgressSchema.index({ user: 1, completedAt: -1 });

export const LessonProgress = model<LessonProgressDoc>("LessonProgress", lessonProgressSchema);
