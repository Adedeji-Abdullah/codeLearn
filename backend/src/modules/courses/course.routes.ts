/**
 * Public course routes (no sign-in needed, but signed-in users get extra info).
 *
 *   GET  /api/courses                          catalog (filter: ?language=&search=)
 *   GET  /api/courses/languages                languages that have courses
 *   GET  /api/courses/:slug                    course page + curriculum
 *   GET  /api/courses/:slug/lessons/:lessonId  lesson player (enrolled / preview only)
 *   POST /api/courses/:courseId/enroll         enroll in a FREE course
 */
import { Router } from "express";
import { z } from "zod";
import { Course, Enrollment } from "../../models/index.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { toObjectId } from "../../lib/query.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { objectId, parse } from "../../middleware/validate.js";
import { enrollUser, isEnrolled } from "../enrollments/enrollment.service.js";
import { getCourseDetail, getLessonForViewer, listLanguages, listPublishedCourses } from "./course.service.js";

export const courseRouter = Router();

const catalogQuery = z.object({
  language: z.string().trim().max(50).optional(),
  search: z.string().trim().max(100).optional(),
});
const slugParam = z.object({ slug: z.string().trim().min(1).max(100) });

courseRouter.get("/", async (req, res) => {
  const filters = parse(catalogQuery, req.query);
  res.json({ courses: await listPublishedCourses(filters) });
});

courseRouter.get("/languages", async (_req, res) => {
  res.json({ languages: await listLanguages() });
});

courseRouter.get("/:slug", async (req, res) => {
  const { slug } = parse(slugParam, req.params);
  res.json({ course: await getCourseDetail(slug, req.auth?.user) });
});

courseRouter.get("/:slug/lessons/:lessonId", async (req, res) => {
  const { slug, lessonId } = parse(slugParam.extend({ lessonId: objectId }), req.params);
  const result = await getLessonForViewer(slug, lessonId, req.auth?.user);

  // Remember the last lesson opened, for "continue where you left off".
  if (req.auth && result.access === "enrolled") {
    await Enrollment.updateOne(
      { user: toObjectId(req.auth.user.id), course: toObjectId(result.course.id) },
      { $set: { lastLesson: toObjectId(result.lesson.id), lastAccessedAt: new Date() } },
    );
  }

  res.json(result);
});

courseRouter.post("/:courseId/enroll", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const { courseId } = parse(z.object({ courseId: objectId }), req.params);

  const course = await Course.findOne({ _id: toObjectId(courseId), isPublished: true }).lean();
  if (!course) throw notFound("Course not found");
  // SECURITY: paid courses can ONLY be unlocked with a valid access code.
  if (course.price > 0) throw badRequest("Redeem an access code to unlock this course.", "ACCESS_CODE_REQUIRED");
  if (await isEnrolled(user.id, course._id)) throw conflict("You are already enrolled", "ALREADY_ENROLLED");

  await enrollUser({ userId: user.id, courseId: course._id, source: "free" });
  res.status(201).json({ enrolled: true, slug: course.slug });
});
