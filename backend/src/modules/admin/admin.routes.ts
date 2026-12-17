/**
 * Admin routes: building courses and seeing who bought them.
 * Every route here requires a signed-in user with role "admin".
 *
 * Courses
 *   GET    /api/admin/stats
 *   GET    /api/admin/courses
 *   POST   /api/admin/courses
 *   GET    /api/admin/courses/:courseId           full course tree (incl. lesson content)
 *   PATCH  /api/admin/courses/:courseId
 *   DELETE /api/admin/courses/:courseId           only if nobody is enrolled
 * Modules
 *   POST   /api/admin/courses/:courseId/modules
 *   PUT    /api/admin/courses/:courseId/modules/order
 *   PATCH  /api/admin/modules/:moduleId
 *   DELETE /api/admin/modules/:moduleId           also deletes its lessons
 * Lessons
 *   POST   /api/admin/modules/:moduleId/lessons
 *   PUT    /api/admin/modules/:moduleId/lessons/order
 *   PATCH  /api/admin/lessons/:lessonId
 *   DELETE /api/admin/lessons/:lessonId
 * Learners & access codes
 *   GET    /api/admin/courses/:courseId/students
 *   POST   /api/admin/courses/:courseId/students  { email } - give someone free access
 *   POST   /api/admin/access-codes                { courseId, email } - issue a one-time paid-course code
 */
import { Router } from "express";
import { z } from "zod";
import type { Types } from "mongoose";
import {
  AccessCode,
  Certificate,
  Course,
  CourseModule,
  Enrollment,
  Lesson,
  LessonProgress,
  User,
  type LessonDoc,
} from "../../models/index.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { toObjectId, trusted } from "../../lib/query.js";
import { sanitizeRichText, toPlainText } from "../../lib/sanitize.js";
import { slugify } from "../../lib/slug.js";
import { currentUser, requireAdmin, requireAuth } from "../../middleware/auth.js";
import { objectId, parse } from "../../middleware/validate.js";
import { issueAccessCode } from "../access-codes/access-code.service.js";
import { getCourseStats, toCourseSummaryDto } from "../courses/course.service.js";
import { enrollUser } from "../enrollments/enrollment.service.js";
import { getProgressForCourses, syncCourseCompletion } from "../progress/progress.service.js";
import {
  courseInput,
  courseUpdate,
  grantAccessInput,
  issueAccessCodeInput,
  lessonInput,
  lessonUpdate,
  moduleInput,
  moduleUpdate,
  paginationQuery,
  reorderInput,
} from "./admin.schemas.js";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const courseIdParam = z.object({ courseId: objectId });
const moduleIdParam = z.object({ moduleId: objectId });
const lessonIdParam = z.object({ lessonId: objectId });

/** ₦ -> kobo. Math.round avoids floating point surprises like 19.99 * 100 = 1998.9999. */
const nairaToKobo = (naira: number) => Math.round(naira * 100);

/** Finds a free slug: "intro-to-js", then "intro-to-js-2", "intro-to-js-3"... */
async function uniqueSlug(title: string, ignoreCourseId?: Types.ObjectId): Promise<string> {
  const base = slugify(title);
  for (let attempt = 1; attempt < 100; attempt++) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    const existing = await Course.findOne({ slug }).select("_id").lean();
    if (!existing || (ignoreCourseId && existing._id.equals(ignoreCourseId))) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

async function loadCourse(courseId: string) {
  const course = await Course.findById(toObjectId(courseId));
  if (!course) throw notFound("Course not found");
  return course;
}

function toAdminLessonDto(lesson: LessonDoc) {
  return {
    id: lesson._id.toString(),
    moduleId: lesson.module.toString(),
    title: lesson.title,
    content: lesson.content,
    youtubeVideoId: lesson.youtubeVideoId,
    youtubeUrl: lesson.youtubeVideoId ? `https://www.youtube.com/watch?v=${lesson.youtubeVideoId}` : "",
    durationMinutes: lesson.durationMinutes,
    isFreePreview: lesson.isFreePreview,
    position: lesson.position,
  };
}

/** Re-checks completion for everyone enrolled, after lessons are added or removed. */
async function resyncCourseCompletions(courseId: Types.ObjectId) {
  const enrollments = await Enrollment.find({ course: courseId }).select("user").lean();
  for (const enrollment of enrollments) {
    await syncCourseCompletion(enrollment.user.toString(), courseId);
  }
}

// ───────────────────────────── Dashboard numbers ─────────────────────────────

adminRouter.get("/stats", async (_req, res) => {
  const [courses, published, learners, enrollments, certificates] = await Promise.all([
    Course.countDocuments(),
    Course.countDocuments({ isPublished: true }),
    User.countDocuments(),
    Enrollment.countDocuments(),
    Certificate.countDocuments(),
  ]);
  res.json({
    stats: { courses, published, learners, enrollments, certificates },
  });
});

// ───────────────────────────────── Courses ──────────────────────────────────

adminRouter.get("/courses", async (_req, res) => {
  const courses = await Course.find().sort({ updatedAt: -1 }).lean();
  const ids = courses.map((course) => course._id);
  const [stats, enrollmentCounts] = await Promise.all([
    getCourseStats(ids),
    Enrollment.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { course: { $in: ids } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
  ]);
  const enrolledByCourse = new Map(enrollmentCounts.map((row) => [row._id.toString(), row.count]));

  res.json({
    courses: courses.map((course) => ({
      ...toCourseSummaryDto(course, stats.get(course._id.toString())!),
      enrollmentCount: enrolledByCourse.get(course._id.toString()) ?? 0,
      updatedAt: course.updatedAt.toISOString(),
    })),
  });
});

adminRouter.post("/courses", async (req, res) => {
  const admin = currentUser(req);
  const input = parse(courseInput, req.body);
  const description = sanitizeRichText(input.description);

  const course = await Course.create({
    title: input.title,
    slug: await uniqueSlug(input.title),
    language: input.language,
    summary: input.summary || toPlainText(description).slice(0, 300),
    description,
    youtubePlaylistId: input.youtubePlaylistUrl,
    level: input.level,
    price: nairaToKobo(input.priceNaira),
    isPublished: input.isPublished,
    createdBy: toObjectId(admin.id),
  });
  res.status(201).json({ course: toCourseSummaryDto(course.toObject(), { moduleCount: 0, lessonCount: 0, totalMinutes: 0 }) });
});

adminRouter.get("/courses/:courseId", async (req, res) => {
  const { courseId } = parse(courseIdParam, req.params);
  const course = await loadCourse(courseId);
  const [modules, lessons, stats] = await Promise.all([
    CourseModule.find({ course: course._id }).sort({ position: 1, _id: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ position: 1, _id: 1 }).lean(),
    getCourseStats([course._id]),
  ]);

  res.json({
    course: {
      ...toCourseSummaryDto(course.toObject(), stats.get(course._id.toString())!),
      description: course.description,
      youtubePlaylistUrl: course.youtubePlaylistId ? `https://www.youtube.com/playlist?list=${course.youtubePlaylistId}` : "",
      priceNaira: course.price / 100,
      modules: modules.map((module) => ({
        id: module._id.toString(),
        title: module.title,
        description: module.description,
        position: module.position,
        lessons: lessons.filter((lesson) => lesson.module.equals(module._id)).map(toAdminLessonDto),
      })),
    },
  });
});

adminRouter.patch("/courses/:courseId", async (req, res) => {
  const { courseId } = parse(courseIdParam, req.params);
  const input = parse(courseUpdate, req.body);
  const course = await loadCourse(courseId);

  if (input.title !== undefined && input.title !== course.title) {
    course.title = input.title;
    course.slug = await uniqueSlug(input.title, course._id);
  }
  if (input.language !== undefined) course.language = input.language;
  if (input.summary !== undefined) course.summary = input.summary;
  if (input.description !== undefined) course.description = sanitizeRichText(input.description);
  if (input.youtubePlaylistUrl !== undefined) course.youtubePlaylistId = input.youtubePlaylistUrl;
  if (input.level !== undefined) course.level = input.level;
  if (input.priceNaira !== undefined) course.price = nairaToKobo(input.priceNaira);
  if (input.isPublished !== undefined) course.isPublished = input.isPublished;

  await course.save();
  const stats = await getCourseStats([course._id]);
  res.json({ course: toCourseSummaryDto(course.toObject(), stats.get(course._id.toString())!) });
});

adminRouter.delete("/courses/:courseId", async (req, res) => {
  const { courseId } = parse(courseIdParam, req.params);
  const course = await loadCourse(courseId);

  // Learners PAID for access - never delete their course out from under them.
  if (await Enrollment.exists({ course: course._id })) {
    throw conflict("Learners are enrolled in this course. Unpublish it instead of deleting.", "HAS_ENROLLMENTS");
  }

  await Promise.all([
    Lesson.deleteMany({ course: course._id }),
    CourseModule.deleteMany({ course: course._id }),
    LessonProgress.deleteMany({ course: course._id }),
    AccessCode.deleteMany({ course: course._id }),
  ]);
  await course.deleteOne();
  res.status(204).end();
});

// ───────────────────────────────── Modules ──────────────────────────────────

adminRouter.post("/courses/:courseId/modules", async (req, res) => {
  const { courseId } = parse(courseIdParam, req.params);
  const input = parse(moduleInput, req.body);
  const course = await loadCourse(courseId);

  // New modules go to the end of the list.
  const position = await CourseModule.countDocuments({ course: course._id });
  const module = await CourseModule.create({ ...input, course: course._id, position });
  res.status(201).json({
    module: { id: module._id.toString(), title: module.title, description: module.description, position, lessons: [] },
  });
});

adminRouter.put("/courses/:courseId/modules/order", async (req, res) => {
  const { courseId } = parse(courseIdParam, req.params);
  const { ids } = parse(reorderInput, req.body);
  const course = await loadCourse(courseId);

  const existing = await CourseModule.find({ course: course._id }).select("_id").lean();
  const sameSet = existing.length === ids.length && existing.every((module) => ids.includes(module._id.toString()));
  if (!sameSet) throw badRequest("The list must contain every module of this course exactly once");

  await CourseModule.bulkWrite(
    ids.map((id, position) => ({
      updateOne: { filter: { _id: toObjectId(id), course: course._id }, update: { $set: { position } } },
    })),
  );
  res.json({ ok: true });
});

adminRouter.patch("/modules/:moduleId", async (req, res) => {
  const { moduleId } = parse(moduleIdParam, req.params);
  const input = parse(moduleUpdate, req.body);
  const module = await CourseModule.findByIdAndUpdate(toObjectId(moduleId), { $set: input }, { new: true }).lean();
  if (!module) throw notFound("Module not found");
  res.json({ module: { id: module._id.toString(), title: module.title, description: module.description } });
});

adminRouter.delete("/modules/:moduleId", async (req, res) => {
  const { moduleId } = parse(moduleIdParam, req.params);
  const module = await CourseModule.findById(toObjectId(moduleId)).lean();
  if (!module) throw notFound("Module not found");

  const lessonIds = (await Lesson.find({ module: module._id }).select("_id").lean()).map((lesson) => lesson._id);
  await Promise.all([
    LessonProgress.deleteMany({ lesson: trusted({ $in: lessonIds }) }),
    Lesson.deleteMany({ module: module._id }),
    CourseModule.deleteOne({ _id: module._id }),
  ]);
  await resyncCourseCompletions(module.course);
  res.status(204).end();
});

// ───────────────────────────────── Lessons ──────────────────────────────────

adminRouter.post("/modules/:moduleId/lessons", async (req, res) => {
  const { moduleId } = parse(moduleIdParam, req.params);
  const input = parse(lessonInput, req.body);
  const module = await CourseModule.findById(toObjectId(moduleId)).lean();
  if (!module) throw notFound("Module not found");

  const position = await Lesson.countDocuments({ module: module._id });
  const lesson = await Lesson.create({
    course: module.course,
    module: module._id,
    title: input.title,
    content: sanitizeRichText(input.content),
    youtubeVideoId: input.youtubeUrl,
    durationMinutes: input.durationMinutes,
    isFreePreview: input.isFreePreview,
    position,
  });
  // A new lesson means "100% complete" learners are no longer complete.
  await resyncCourseCompletions(module.course);
  res.status(201).json({ lesson: toAdminLessonDto(lesson.toObject()) });
});

adminRouter.put("/modules/:moduleId/lessons/order", async (req, res) => {
  const { moduleId } = parse(moduleIdParam, req.params);
  const { ids } = parse(reorderInput, req.body);
  const module = await CourseModule.findById(toObjectId(moduleId)).lean();
  if (!module) throw notFound("Module not found");

  const existing = await Lesson.find({ module: module._id }).select("_id").lean();
  const sameSet = existing.length === ids.length && existing.every((lesson) => ids.includes(lesson._id.toString()));
  if (!sameSet) throw badRequest("The list must contain every lesson of this module exactly once");

  await Lesson.bulkWrite(
    ids.map((id, position) => ({
      updateOne: { filter: { _id: toObjectId(id), module: module._id }, update: { $set: { position } } },
    })),
  );
  res.json({ ok: true });
});

adminRouter.get("/lessons/:lessonId", async (req, res) => {
  const { lessonId } = parse(lessonIdParam, req.params);
  const lesson = await Lesson.findById(toObjectId(lessonId)).lean();
  if (!lesson) throw notFound("Lesson not found");
  res.json({ lesson: toAdminLessonDto(lesson) });
});

adminRouter.patch("/lessons/:lessonId", async (req, res) => {
  const { lessonId } = parse(lessonIdParam, req.params);
  const input = parse(lessonUpdate, req.body);
  const lesson = await Lesson.findById(toObjectId(lessonId));
  if (!lesson) throw notFound("Lesson not found");

  if (input.title !== undefined) lesson.title = input.title;
  if (input.content !== undefined) lesson.content = sanitizeRichText(input.content);
  if (input.youtubeUrl !== undefined) lesson.youtubeVideoId = input.youtubeUrl;
  if (input.durationMinutes !== undefined) lesson.durationMinutes = input.durationMinutes;
  if (input.isFreePreview !== undefined) lesson.isFreePreview = input.isFreePreview;

  if (input.moduleId !== undefined && input.moduleId !== lesson.module.toString()) {
    // Only allow moving within the SAME course.
    const target = await CourseModule.findOne({ _id: toObjectId(input.moduleId), course: lesson.course }).lean();
    if (!target) throw badRequest("That module is not part of this course");
    lesson.module = target._id;
    lesson.position = await Lesson.countDocuments({ module: target._id });
  }

  await lesson.save();
  res.json({ lesson: toAdminLessonDto(lesson.toObject()) });
});

adminRouter.delete("/lessons/:lessonId", async (req, res) => {
  const { lessonId } = parse(lessonIdParam, req.params);
  const lesson = await Lesson.findById(toObjectId(lessonId)).lean();
  if (!lesson) throw notFound("Lesson not found");

  await Promise.all([LessonProgress.deleteMany({ lesson: lesson._id }), Lesson.deleteOne({ _id: lesson._id })]);
  await resyncCourseCompletions(lesson.course);
  res.status(204).end();
});

// ────────────────────────── Learners & access codes ─────────────────────────

adminRouter.post("/access-codes", async (req, res) => {
  const admin = currentUser(req);
  const { courseId, email } = parse(issueAccessCodeInput, req.body);
  const [course, user] = await Promise.all([
    Course.findById(toObjectId(courseId)),
    User.findOne({ email }).select("_id").lean(),
  ]);
  if (!course) throw notFound("Course not found");
  if (!course.isPublished) throw conflict("Publish the course before issuing access codes.", "COURSE_NOT_PUBLISHED");
  if (course.price <= 0) throw badRequest("Access codes are only for paid courses.", "COURSE_IS_FREE");
  if (!user) throw notFound("No account uses that email. Ask the learner to sign up first.");
  if (await Enrollment.exists({ user: user._id, course: course._id })) {
    throw conflict("This learner already has access to the course.", "ALREADY_ENROLLED");
  }

  const accessCode = await issueAccessCode({
    userId: user._id.toString(),
    courseId: course._id.toString(),
    adminId: admin.id,
  });
  res.status(201).json({ accessCode });
});

adminRouter.get("/courses/:courseId/students", async (req, res) => {
  const { courseId } = parse(courseIdParam, req.params);
  const { page, pageSize } = parse(paginationQuery, req.query);
  const course = await loadCourse(courseId);

  const [total, enrollments] = await Promise.all([
    Enrollment.countDocuments({ course: course._id }),
    Enrollment.find({ course: course._id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);
  const users = await User.find({ _id: trusted({ $in: enrollments.map((e) => e.user) }) }).select("name email").lean();
  const userById = new Map(users.map((user) => [user._id.toString(), user]));

  // Progress per student for this one course.
  const students = await Promise.all(
    enrollments.map(async (enrollment) => {
      const progress = (await getProgressForCourses(enrollment.user.toString(), [course._id])).get(course._id.toString())!;
      const user = userById.get(enrollment.user.toString());
      return {
        userId: enrollment.user.toString(),
        name: user?.name ?? "Unknown",
        email: user?.email ?? "",
        source: enrollment.source,
        enrolledAt: enrollment.createdAt.toISOString(),
        completedAt: enrollment.completedAt?.toISOString() ?? null,
        progress,
      };
    }),
  );

  res.json({ students, total, page, pageSize });
});

adminRouter.post("/courses/:courseId/students", async (req, res) => {
  const { courseId } = parse(courseIdParam, req.params);
  const { email } = parse(grantAccessInput, req.body);
  const course = await loadCourse(courseId);

  const user = await User.findOne({ email }).select("_id").lean();
  if (!user) throw notFound("No account uses that email. Ask the learner to sign up first.");

  await enrollUser({ userId: user._id.toString(), courseId: course._id, source: "admin" });
  res.status(201).json({ enrolled: true });
});
