/**
 * Course read logic: the catalog, the course page (with its curriculum) and the
 * lesson player. Writing courses is in modules/admin.
 *
 * The functions named `to...Dto` turn database documents into the exact JSON
 * shape the frontend receives ("DTO" = Data Transfer Object). Keeping this in one
 * place means we never accidentally send a field we didn't mean to.
 */
import type { Types } from "mongoose";
import { Certificate, Course, CourseModule, Lesson, type CourseDoc, type LessonDoc, type ModuleDoc } from "../../models/index.js";
import { escapeRegex, toObjectId } from "../../lib/query.js";
import { forbidden, notFound } from "../../lib/errors.js";
import type { AuthUser } from "../../middleware/auth.js";
import { findEnrollment } from "../enrollments/enrollment.service.js";
import { getCompletedLessonIds, getCourseProgress, getOrderedLessonIds } from "../progress/progress.service.js";

interface CourseStats {
  moduleCount: number;
  lessonCount: number;
  totalMinutes: number;
}

export function toCourseSummaryDto(course: CourseDoc, stats: CourseStats) {
  return {
    id: course._id.toString(),
    slug: course.slug,
    title: course.title,
    language: course.language,
    summary: course.summary,
    level: course.level,
    price: course.price,
    currency: course.currency,
    isPublished: course.isPublished,
    ...stats,
  };
}

/** Counts modules, lessons and total minutes for many courses at once. */
export async function getCourseStats(courseIds: Types.ObjectId[]): Promise<Map<string, CourseStats>> {
  const [moduleCounts, lessonStats] = await Promise.all([
    CourseModule.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
    Lesson.aggregate<{ _id: Types.ObjectId; count: number; minutes: number }>([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: "$course", count: { $sum: 1 }, minutes: { $sum: "$durationMinutes" } } },
    ]),
  ]);

  const modules = new Map(moduleCounts.map((row) => [row._id.toString(), row.count]));
  const lessons = new Map(lessonStats.map((row) => [row._id.toString(), row]));

  return new Map(
    courseIds.map((id) => {
      const key = id.toString();
      const lessonRow = lessons.get(key);
      return [
        key,
        { moduleCount: modules.get(key) ?? 0, lessonCount: lessonRow?.count ?? 0, totalMinutes: lessonRow?.minutes ?? 0 },
      ];
    }),
  );
}

/** The public catalog: published courses, optionally filtered by language or search text. */
export async function listPublishedCourses(filters: { language?: string; search?: string }) {
  const query: Record<string, unknown> = { isPublished: true };
  if (filters.language) {
    // Case-insensitive exact match, so "javascript" finds "JavaScript".
    query.language = new RegExp(`^${escapeRegex(filters.language)}$`, "i");
  }
  if (filters.search) {
    // escapeRegex stops someone sending a "regex bomb" that freezes the database.
    query.title = new RegExp(escapeRegex(filters.search), "i");
  }

  const courses = await Course.find(query).sort({ createdAt: -1 }).limit(100).lean();
  const stats = await getCourseStats(courses.map((course) => course._id));
  return courses.map((course) => toCourseSummaryDto(course, stats.get(course._id.toString())!));
}

/** Every language that has at least one published course, with a count. */
export async function listLanguages() {
  const rows = await Course.aggregate<{ _id: string; count: number }>([
    { $match: { isPublished: true } },
    { $group: { _id: "$language", count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((row) => ({ language: row._id, courseCount: row.count }));
}

/** Loads a course by slug. Unpublished courses are only visible to admins. */
export async function findViewableCourse(slug: string, viewer: AuthUser | undefined) {
  const course = await Course.findOne({ slug }).lean();
  if (!course) throw notFound("Course not found");
  if (!course.isPublished && viewer?.role !== "admin") throw notFound("Course not found");
  return course;
}

/** Modules and lessons of a course, sorted for display. */
export async function getCurriculum(courseId: Types.ObjectId) {
  const [modules, lessons] = await Promise.all([
    CourseModule.find({ course: courseId }).sort({ position: 1, _id: 1 }).lean(),
    Lesson.find({ course: courseId })
      .sort({ position: 1, _id: 1 })
      // Don't load the (possibly big) lesson content for the outline.
      .select("-content")
      .lean(),
  ]);
  return { modules, lessons };
}

function groupLessonsByModule<T extends Pick<LessonDoc, "module">>(modules: ModuleDoc[], lessons: T[]) {
  return modules.map((module) => ({
    module,
    lessons: lessons.filter((lesson) => lesson.module.toString() === module._id.toString()),
  }));
}

/** Everything the course page needs, including the viewer's progress if signed in. */
export async function getCourseDetail(slug: string, viewer: AuthUser | undefined) {
  const course = await findViewableCourse(slug, viewer);
  const [{ modules, lessons }, statsMap] = await Promise.all([getCurriculum(course._id), getCourseStats([course._id])]);

  let viewerState = null;
  let completed = new Set<string>();

  if (viewer) {
    const [enrollment, certificate] = await Promise.all([
      findEnrollment(viewer.id, course._id),
      Certificate.findOne({ user: toObjectId(viewer.id), course: course._id }).select("code").lean(),
    ]);
    if (enrollment) completed = await getCompletedLessonIds(viewer.id, course._id);
    viewerState = {
      isEnrolled: Boolean(enrollment),
      isAdmin: viewer.role === "admin",
      progress: enrollment ? await getCourseProgress(viewer.id, course._id) : null,
      lastLessonId: enrollment?.lastLesson?.toString() ?? null,
      certificateCode: certificate?.code ?? null,
    };
  }

  return {
    ...toCourseSummaryDto(course, statsMap.get(course._id.toString())!),
    description: course.description,
    youtubePlaylistId: viewerState?.isEnrolled || viewerState?.isAdmin ? course.youtubePlaylistId : null,
    modules: groupLessonsByModule(modules, lessons).map(({ module, lessons: moduleLessons }) => ({
      id: module._id.toString(),
      title: module.title,
      description: module.description,
      lessons: moduleLessons.map((lesson) => ({
        id: lesson._id.toString(),
        title: lesson.title,
        durationMinutes: lesson.durationMinutes,
        isFreePreview: lesson.isFreePreview,
        hasVideo: Boolean(lesson.youtubeVideoId),
        isCompleted: completed.has(lesson._id.toString()),
      })),
    })),
    viewer: viewerState,
  };
}

/**
 * One lesson with its full content - the lesson player.
 *
 * SECURITY: this is where we enforce "you must own the course". The video ID and
 * the notes are only returned to enrolled learners, admins, or for free previews.
 */
export async function getLessonForViewer(slug: string, lessonId: string, viewer: AuthUser | undefined) {
  const course = await findViewableCourse(slug, viewer);
  const lesson = await Lesson.findOne({ _id: toObjectId(lessonId), course: course._id }).lean();
  if (!lesson) throw notFound("Lesson not found");

  const enrollment = viewer ? await findEnrollment(viewer.id, course._id) : null;
  const isAdmin = viewer?.role === "admin";
  const access = enrollment ? "enrolled" : isAdmin ? "admin" : lesson.isFreePreview ? "preview" : null;

  if (!access) {
    throw forbidden("Enroll in this course to watch this lesson", "NOT_ENROLLED");
  }

  const [module, orderedIds, completed] = await Promise.all([
    CourseModule.findById(lesson.module).select("title").lean(),
    getOrderedLessonIds(course._id),
    enrollment ? getCompletedLessonIds(viewer!.id, course._id) : Promise.resolve(new Set<string>()),
  ]);

  const index = orderedIds.findIndex((id) => id.equals(lesson._id));

  return {
    course: { id: course._id.toString(), slug: course.slug, title: course.title, language: course.language },
    lesson: {
      id: lesson._id.toString(),
      title: lesson.title,
      content: lesson.content,
      youtubeVideoId: lesson.youtubeVideoId,
      durationMinutes: lesson.durationMinutes,
      isFreePreview: lesson.isFreePreview,
      moduleId: lesson.module.toString(),
      moduleTitle: module?.title ?? "",
      isCompleted: completed.has(lesson._id.toString()),
      position: index + 1,
      totalLessons: orderedIds.length,
      previousLessonId: index > 0 ? orderedIds[index - 1]!.toString() : null,
      nextLessonId: index >= 0 && index < orderedIds.length - 1 ? orderedIds[index + 1]!.toString() : null,
    },
    access,
  };
}
