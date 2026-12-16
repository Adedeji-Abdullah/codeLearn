/**
 * Lesson completion.
 *
 *   POST   /api/lessons/:lessonId/complete   mark a lesson as done
 *   DELETE /api/lessons/:lessonId/complete   un-mark it
 *
 * Both return the updated course progress. When the last lesson is completed the
 * response also contains the freshly issued certificate.
 */
import { Router } from "express";
import { z } from "zod";
import { Lesson, LessonProgress } from "../../models/index.js";
import { forbidden, notFound } from "../../lib/errors.js";
import { toObjectId } from "../../lib/query.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { objectId, parse } from "../../middleware/validate.js";
import { isEnrolled } from "../enrollments/enrollment.service.js";
import { syncCourseCompletion } from "./progress.service.js";

export const progressRouter = Router();

const params = z.object({ lessonId: objectId });

/** Loads the lesson and checks the user is enrolled in its course. */
async function loadLessonForLearner(userId: string, lessonId: string) {
  const lesson = await Lesson.findById(toObjectId(lessonId)).select("course").lean();
  if (!lesson) throw notFound("Lesson not found");
  if (!(await isEnrolled(userId, lesson.course))) {
    throw forbidden("Enroll in this course to track your progress", "NOT_ENROLLED");
  }
  return lesson;
}

progressRouter.post("/:lessonId/complete", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const { lessonId } = parse(params, req.params);
  const lesson = await loadLessonForLearner(user.id, lessonId);

  // upsert = "create it if it doesn't exist", so completing twice is harmless.
  await LessonProgress.updateOne(
    { user: toObjectId(user.id), lesson: lesson._id },
    { $setOnInsert: { course: lesson.course, completedAt: new Date() } },
    { upsert: true },
  ).catch((error: unknown) => {
    if (!(typeof error === "object" && error && "code" in error && error.code === 11000)) throw error;
  });

  const { progress, certificate } = await syncCourseCompletion(user.id, lesson.course);
  res.json({ progress, certificateCode: certificate?.code ?? null });
});

progressRouter.delete("/:lessonId/complete", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const { lessonId } = parse(params, req.params);
  const lesson = await loadLessonForLearner(user.id, lessonId);

  await LessonProgress.deleteOne({ user: toObjectId(user.id), lesson: lesson._id });
  const { progress, certificate } = await syncCourseCompletion(user.id, lesson.course);
  res.json({ progress, certificateCode: certificate?.code ?? null });
});
