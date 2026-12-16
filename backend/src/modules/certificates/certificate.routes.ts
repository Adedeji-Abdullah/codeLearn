/**
 * Certificates.
 *
 *   GET  /api/certificates/:code                public: verify a certificate
 *   POST /api/certificates/courses/:courseId    learner: claim certificate for a 100% course
 *
 * The certificate DESIGN lives on the frontend (a static template). The API only
 * provides the data that goes into it: learner name, course title, date, code.
 */
import { Router } from "express";
import { z } from "zod";
import { Certificate } from "../../models/index.js";
import { badRequest, notFound } from "../../lib/errors.js";
import { toObjectId } from "../../lib/query.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { objectId, parse } from "../../middleware/validate.js";
import { isEnrolled } from "../enrollments/enrollment.service.js";
import { syncCourseCompletion } from "../progress/progress.service.js";

export const certificateRouter = Router();

export function toCertificateDto(certificate: {
  code: string;
  recipientName: string;
  courseTitle: string;
  courseLanguage: string;
  issuedAt: Date;
  course: { toString(): string };
}) {
  return {
    code: certificate.code,
    recipientName: certificate.recipientName,
    courseTitle: certificate.courseTitle,
    courseLanguage: certificate.courseLanguage,
    issuedAt: certificate.issuedAt.toISOString(),
    courseId: certificate.course.toString(),
  };
}

certificateRouter.get("/:code", async (req, res) => {
  const { code } = parse(z.object({ code: z.string().regex(/^CL-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/) }), req.params);
  const certificate = await Certificate.findOne({ code }).lean();
  if (!certificate) throw notFound("Certificate not found");
  res.json({ certificate: toCertificateDto(certificate) });
});

certificateRouter.post("/courses/:courseId", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const { courseId } = parse(z.object({ courseId: objectId }), req.params);
  const course = toObjectId(courseId);

  if (!(await isEnrolled(user.id, course))) throw notFound("Course not found");
  const { progress, certificate } = await syncCourseCompletion(user.id, course);
  if (!certificate) {
    throw badRequest(
      `Finish every lesson first (${progress.completedLessons}/${progress.totalLessons} done)`,
      "COURSE_NOT_COMPLETED",
    );
  }
  res.status(201).json({ certificate: toCertificateDto(certificate) });
});
