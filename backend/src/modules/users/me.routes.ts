/**
 * Routes about the signed-in learner ("me").
 *
 *   GET /api/me/dashboard      everything the dashboard shows (stats, streak, activity...)
 *   GET /api/me/courses        courses I'm enrolled in, with progress
 *   GET /api/me/certificates   certificates I've earned
 *   GET /api/me/payments       my payment history
 *
 * Profile data itself (name, email, avatar) comes from better-auth's session.
 */
import { Router } from "express";
import { z } from "zod";
import type { Types } from "mongoose";
import { Certificate, Course, Enrollment, Lesson, LessonProgress, Payment, User } from "../../models/index.js";
import { toObjectId, trusted } from "../../lib/query.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { parse } from "../../middleware/validate.js";
import { getCourseStats, toCourseSummaryDto } from "../courses/course.service.js";
import { getProgressForCourses } from "../progress/progress.service.js";
import { toCertificateDto } from "../certificates/certificate.routes.js";

export const meRouter = Router();
meRouter.use(requireAuth); // every route in this file needs a signed-in user

/** Minutes of learning per day we celebrate as "goal reached". */
const DAILY_GOAL_MINUTES = 30;
const XP_PER_LESSON = 10;
const XP_PER_CERTIFICATE = 100;

/**
 * The browser sends its timezone offset (from `new Date().getTimezoneOffset()`)
 * so "today" and the weekly chart match the learner's local days.
 */
const dashboardQuery = z.object({
  tzOffset: z.coerce.number().int().min(-840).max(840).default(0),
});

/** -60 (what JS gives for UTC+1) -> "+01:00", the format MongoDB understands. */
function toTimezone(offsetMinutes: number): string {
  const total = -offsetMinutes;
  const sign = total >= 0 ? "+" : "-";
  const abs = Math.abs(total);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

/** "YYYY-MM-DD" for a date shifted into the learner's timezone. */
function localDay(date: Date, offsetMinutes: number): string {
  return new Date(date.getTime() - offsetMinutes * 60_000).toISOString().slice(0, 10);
}

/** Enrolled courses with progress, most recently studied first. */
async function getMyCourses(userId: string) {
  const enrollments = await Enrollment.find({ user: toObjectId(userId) })
    .sort({ lastAccessedAt: -1, createdAt: -1 })
    .lean();
  const courseIds = enrollments.map((enrollment) => enrollment.course);

  const [courses, stats, progress] = await Promise.all([
    Course.find({ _id: trusted({ $in: courseIds }) }).lean(),
    getCourseStats(courseIds),
    getProgressForCourses(userId, courseIds),
  ]);
  const courseById = new Map(courses.map((course) => [course._id.toString(), course]));

  return enrollments.flatMap((enrollment) => {
    const course = courseById.get(enrollment.course.toString());
    if (!course) return []; // course was deleted
    const key = course._id.toString();
    return [
      {
        ...toCourseSummaryDto(course, stats.get(key)!),
        progress: progress.get(key)!,
        enrolledAt: enrollment.createdAt.toISOString(),
        lastAccessedAt: enrollment.lastAccessedAt?.toISOString() ?? null,
        lastLessonId: enrollment.lastLesson?.toString() ?? null,
        completedAt: enrollment.completedAt?.toISOString() ?? null,
      },
    ];
  });
}

/** Consecutive days (ending today or yesterday) with at least one completed lesson. */
function computeStreak(activeDays: Set<string>, offsetMinutes: number): number {
  const day = new Date();
  // If nothing yet today, the streak is still alive if yesterday was active.
  if (!activeDays.has(localDay(day, offsetMinutes))) day.setUTCDate(day.getUTCDate() - 1);

  let streak = 0;
  while (activeDays.has(localDay(day, offsetMinutes))) {
    streak += 1;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  return streak;
}

/** Top learners by XP. Only first name + initial are shown, for privacy. */
async function getLeaderboard(viewerId: string) {
  const rows = await LessonProgress.aggregate<{ _id: Types.ObjectId; lessons: number }>([
    { $group: { _id: "$user", lessons: { $sum: 1 } } },
    { $sort: { lessons: -1, _id: 1 } },
    { $limit: 5 },
  ]);
  const users = await User.find({ _id: trusted({ $in: rows.map((row) => row._id) }) }).select("name").lean();
  const nameById = new Map(users.map((user) => [user._id.toString(), user.name ?? "Learner"]));

  return rows.map((row, index) => {
    const [first = "Learner", last] = (nameById.get(row._id.toString()) ?? "Learner").split(" ");
    return {
      rank: index + 1,
      name: last ? `${first} ${last[0]}.` : first,
      xp: row.lessons * XP_PER_LESSON,
      isYou: row._id.toString() === viewerId,
    };
  });
}

meRouter.get("/dashboard", async (req, res) => {
  const user = currentUser(req);
  const { tzOffset } = parse(dashboardQuery, req.query);
  const userId = toObjectId(user.id);

  const since = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000); // ~1 year back is plenty for streaks

  const [courses, certificateCount, completions, leaderboard] = await Promise.all([
    getMyCourses(user.id),
    Certificate.countDocuments({ user: userId }),
    LessonProgress.find({ user: userId, completedAt: trusted({ $gte: since }) })
      .select("lesson completedAt")
      .lean(),
    getLeaderboard(user.id),
  ]);

  // Minutes for each completed lesson (from the lesson's duration).
  const lessons = await Lesson.find({ _id: trusted({ $in: completions.map((c) => c.lesson) }) })
    .select("durationMinutes")
    .lean();
  const minutesByLesson = new Map(lessons.map((lesson) => [lesson._id.toString(), lesson.durationMinutes]));

  // Bucket completions by local day.
  const minutesByDay = new Map<string, number>();
  const lessonsByDay = new Map<string, number>();
  for (const completion of completions) {
    const day = localDay(completion.completedAt, tzOffset);
    lessonsByDay.set(day, (lessonsByDay.get(day) ?? 0) + 1);
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + (minutesByLesson.get(completion.lesson.toString()) ?? 0));
  }

  // The last 7 days, oldest first, for the activity chart.
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.now() - (6 - index) * 24 * 60 * 60 * 1000);
    const day = localDay(date, tzOffset);
    return { date: day, minutes: minutesByDay.get(day) ?? 0, lessons: lessonsByDay.get(day) ?? 0 };
  });

  const totalLessonsCompleted = await LessonProgress.countDocuments({ user: userId });
  const today = week[week.length - 1]!;
  const continueCourse = courses.find((course) => course.lastLessonId && !course.completedAt) ?? null;

  res.json({
    stats: {
      streakDays: computeStreak(new Set(lessonsByDay.keys()), tzOffset),
      xp: totalLessonsCompleted * XP_PER_LESSON + certificateCount * XP_PER_CERTIFICATE,
      lessonsCompleted: totalLessonsCompleted,
      lessonsThisWeek: week.reduce((sum, day) => sum + day.lessons, 0),
      minutesThisWeek: week.reduce((sum, day) => sum + day.minutes, 0),
      coursesEnrolled: courses.length,
      coursesCompleted: courses.filter((course) => course.completedAt).length,
      certificates: certificateCount,
    },
    dailyGoal: { goalMinutes: DAILY_GOAL_MINUTES, minutesToday: today.minutes },
    activity: week,
    courses,
    continueLearning: continueCourse
      ? { slug: continueCourse.slug, title: continueCourse.title, lessonId: continueCourse.lastLessonId, progress: continueCourse.progress }
      : null,
    leaderboard,
  });
});

meRouter.get("/courses", async (req, res) => {
  res.json({ courses: await getMyCourses(currentUser(req).id) });
});

meRouter.get("/certificates", async (req, res) => {
  const certificates = await Certificate.find({ user: toObjectId(currentUser(req).id) })
    .sort({ issuedAt: -1 })
    .lean();
  res.json({ certificates: certificates.map(toCertificateDto) });
});

meRouter.get("/payments", async (req, res) => {
  const payments = await Payment.find({ user: toObjectId(currentUser(req).id) })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate<{ course: { title: string; slug: string } | null }>("course", "title slug")
    .lean();
  res.json({
    payments: payments.map((payment) => ({
      reference: payment.reference,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      paidAt: payment.paidAt?.toISOString() ?? null,
      createdAt: payment.createdAt.toISOString(),
      course: payment.course ? { title: payment.course.title, slug: payment.course.slug } : null,
    })),
  });
});
