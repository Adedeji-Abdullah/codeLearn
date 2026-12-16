/**
 * Enrollment = access to a course. These helpers answer "can this user see this
 * course's lessons?" and create enrollments safely.
 */
import type { Types } from "mongoose";
import { Enrollment } from "../../models/index.js";
import { toObjectId } from "../../lib/query.js";

export async function findEnrollment(userId: string, courseId: Types.ObjectId) {
  return Enrollment.findOne({ user: toObjectId(userId), course: courseId }).lean();
}

export async function isEnrolled(userId: string, courseId: Types.ObjectId): Promise<boolean> {
  return (await Enrollment.exists({ user: toObjectId(userId), course: courseId })) !== null;
}

/**
 * Enrolls a user. Safe to call more than once: if the enrollment already exists
 * nothing changes. (`$setOnInsert` only writes when a NEW document is created.)
 */
export async function enrollUser(input: {
  userId: string;
  courseId: Types.ObjectId;
  source: "payment" | "free" | "admin";
  paymentId?: Types.ObjectId;
}) {
  const filter = { user: toObjectId(input.userId), course: input.courseId };
  try {
    await Enrollment.updateOne(
      filter,
      { $setOnInsert: { source: input.source, payment: input.paymentId ?? null } },
      { upsert: true },
    );
  } catch (error) {
    // Two requests raced to create the same enrollment; the unique index stopped
    // the second one. The user IS enrolled, so this is fine.
    if (!(typeof error === "object" && error && "code" in error && error.code === 11000)) throw error;
  }
  return Enrollment.findOne(filter).lean();
}
