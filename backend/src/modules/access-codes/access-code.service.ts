import { createHash } from "node:crypto";
import { AccessCode, Course, Enrollment } from "../../models/index.js";
import { badRequest, conflict } from "../../lib/errors.js";
import { generateCode } from "../../lib/code.js";
import { toObjectId } from "../../lib/query.js";
import { enrollUser, isEnrolled } from "../enrollments/enrollment.service.js";

function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

export async function issueAccessCode(input: { userId: string; courseId: string; adminId: string }) {
  const code = generateCode();
  await AccessCode.create({
    codeHash: hashCode(code),
    user: toObjectId(input.userId),
    course: toObjectId(input.courseId),
    createdBy: toObjectId(input.adminId),
  });
  return code;
}

export async function redeemAccessCode(userId: string, code: string) {
  const user = toObjectId(userId);
  const codeHash = hashCode(code);
  const accessCode = await AccessCode.findOne({ codeHash, user, redeemedAt: null });
  if (!accessCode) {
    throw badRequest("This access code is invalid, already used, or belongs to another account.", "INVALID_ACCESS_CODE");
  }
  if (await isEnrolled(userId, accessCode.course)) {
    throw conflict("You already have access to this course.", "ALREADY_ENROLLED");
  }

  const course = await Course.findOne({ _id: accessCode.course, isPublished: true }).select("slug").lean();
  if (!course) throw conflict("This course is unavailable. Please contact support.", "COURSE_UNAVAILABLE");

  const redeemed = await AccessCode.findOneAndUpdate(
    { _id: accessCode._id, user, redeemedAt: null },
    { $set: { redeemedAt: new Date() } },
  );
  if (!redeemed) {
    throw badRequest("This access code is invalid, already used, or belongs to another account.", "INVALID_ACCESS_CODE");
  }

  try {
    await enrollUser({ userId, courseId: accessCode.course, source: "access_code" });
  } catch (error) {
    await AccessCode.updateOne({ _id: accessCode._id, user }, { $set: { redeemedAt: null } });
    throw error;
  }
  return { courseSlug: course.slug };
}
