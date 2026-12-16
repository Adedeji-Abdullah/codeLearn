/**
 * Module = a chapter of a course, e.g. "Getting started" or "Functions".
 * `position` controls the order modules are shown in (0, 1, 2...).
 */
import { Schema, model, type Types } from "mongoose";

export interface ModuleDoc {
  _id: Types.ObjectId;
  course: Types.ObjectId;
  title: string;
  description: string;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

const moduleSchema = new Schema<ModuleDoc>(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, default: "", maxlength: 500 },
    position: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

// Named "CourseModule" because "Module" is a confusing name in JavaScript land.
export const CourseModule = model<ModuleDoc>("CourseModule", moduleSchema);
