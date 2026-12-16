/**
 * Certificate = proof a learner finished a course.
 *
 * We copy the learner's name and the course title INTO the certificate when it's
 * issued (a "snapshot"), so the certificate never changes even if the course is
 * renamed later. The public `code` lets anyone verify it at /certificates/<code>.
 */
import { Schema, model, type Types } from "mongoose";

export interface CertificateDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  course: Types.ObjectId;
  /** Public, hard-to-guess ID, e.g. "CL-7F3K-9QXM-2HDP". */
  code: string;
  recipientName: string;
  courseTitle: string;
  courseLanguage: string;
  issuedAt: Date;
}

const certificateSchema = new Schema<CertificateDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    code: { type: String, required: true, unique: true },
    recipientName: { type: String, required: true },
    courseTitle: { type: String, required: true },
    courseLanguage: { type: String, required: true },
    issuedAt: { type: Date, required: true, default: () => new Date() },
  },
  { versionKey: false },
);

certificateSchema.index({ user: 1, course: 1 }, { unique: true });

export const Certificate = model<CertificateDoc>("Certificate", certificateSchema);
