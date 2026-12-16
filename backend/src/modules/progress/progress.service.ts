/**
 * Progress calculations, shared by the course page, the lesson player and the
 * dashboard.
 *
 *   progress % = lessons the learner completed / lessons in the course
 */
import { Types } from "mongoose";
import { Certificate, Course, Enrollment, Lesson, LessonProgress, User } from "../../models/index.js";
import { toObjectId } from "../../lib/query.js";
import { randomBytes } from "node:crypto";

export interface CourseProgress {
  completedLessons: number;
  totalLessons: number;
  /** 0 - 100, rounded down so we never show 100% before it's really done. */
  percent: number;
}

export function toPercent(completed: number, total: number): number {
  if (total === 0) return 0;
  return Math.floor((completed / total) * 100);
}

/** Progress for one user in one course. */
export async function getCourseProgress(userId: string, courseId: Types.ObjectId): Promise<CourseProgress> {
  const [totalLessons, completedLessons] = await Promise.all([
    Lesson.countDocuments({ course: courseId }),
    LessonProgress.countDocuments({ user: toObjectId(userId), course: courseId }),
  ]);
  return { completedLessons, totalLessons, percent: toPercent(completedLessons, totalLessons) };
}

/**
 * Progress for one user across many courses, in just two database queries
 * (instead of two per course). Returns a Map keyed by course id string.
 */
export async function getProgressForCourses(
  userId: string,
  courseIds: Types.ObjectId[],
): Promise<Map<string, CourseProgress>> {
  const [totals, completed] = await Promise.all([
    Lesson.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
    LessonProgress.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { user: toObjectId(userId), course: { $in: courseIds } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
  ]);

  const totalByCourse = new Map(totals.map((row) => [row._id.toString(), row.count]));
  const doneByCourse = new Map(completed.map((row) => [row._id.toString(), row.count]));

  const result = new Map<string, CourseProgress>();
  for (const id of courseIds) {
    const key = id.toString();
    const totalLessons = totalByCourse.get(key) ?? 0;
    const completedLessons = doneByCourse.get(key) ?? 0;
    result.set(key, { totalLessons, completedLessons, percent: toPercent(completedLessons, totalLessons) });
  }
  return result;
}

/** IDs of the lessons this user completed in a course (as strings). */
export async function getCompletedLessonIds(userId: string, courseId: Types.ObjectId): Promise<Set<string>> {
  const rows = await LessonProgress.find({ user: toObjectId(userId), course: courseId }).select("lesson").lean();
  return new Set(rows.map((row) => row.lesson.toString()));
}

/** Generates a hard-to-guess certificate code like "CL-7F3K-9QXM-2HDP". */
export function generateCertificateCode(): string {
  // No 0/O/1/I so codes are easy to read and type.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  const chars = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  return `CL-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

/**
 * Call after a lesson is completed or un-completed. Updates the enrollment's
 * `completedAt` and issues the certificate the first time the course hits 100%.
 *
 * Returns the certificate if the course is complete, otherwise null.
 */
export async function syncCourseCompletion(userId: string, courseId: Types.ObjectId) {
  const progress = await getCourseProgress(userId, courseId);
  const user = toObjectId(userId);
  const isComplete = progress.totalLessons > 0 && progress.completedLessons >= progress.totalLessons;

  if (!isComplete) {
    await Enrollment.updateOne({ user, course: courseId }, { $set: { completedAt: null } });
    return { progress, certificate: null };
  }

  await Enrollment.updateOne(
    // Only set the completion date the FIRST time.
    { user, course: courseId, completedAt: null },
    { $set: { completedAt: new Date() } },
  );

  const certificate = await issueCertificate(userId, courseId);
  return { progress, certificate };
}

/**
 * Creates the certificate if it doesn't exist yet (safe to call many times).
 * The learner's name and course title are copied in at this moment.
 */
export async function issueCertificate(userId: string, courseId: Types.ObjectId) {
  const user = toObjectId(userId);
  const existing = await Certificate.findOne({ user, course: courseId }).lean();
  if (existing) return existing;

  const [learner, course] = await Promise.all([
    User.findById(user).select("name email").lean(),
    Course.findById(courseId).select("title language").lean(),
  ]);
  if (!learner || !course) return null;

  try {
    const created = await Certificate.create({
      user,
      course: courseId,
      code: generateCertificateCode(),
      recipientName: learner.name || learner.email,
      courseTitle: course.title,
      courseLanguage: course.language,
    });
    return created.toObject();
  } catch (error) {
    // Two requests raced and the other one created it first - just return that one.
    if (typeof error === "object" && error && "code" in error && error.code === 11000) {
      return Certificate.findOne({ user, course: courseId }).lean();
    }
    throw error;
  }
}

/** Lesson IDs in a course, in display order (module position, then lesson position). */
export async function getOrderedLessonIds(courseId: Types.ObjectId): Promise<Types.ObjectId[]> {
  const rows = await Lesson.aggregate<{ _id: Types.ObjectId }>([
    { $match: { course: courseId } },
    { $lookup: { from: "coursemodules", localField: "module", foreignField: "_id", as: "mod" } },
    { $unwind: "$mod" },
    { $sort: { "mod.position": 1, position: 1, _id: 1 } },
    { $project: { _id: 1 } },
  ]);
  return rows.map((row) => row._id);
}

