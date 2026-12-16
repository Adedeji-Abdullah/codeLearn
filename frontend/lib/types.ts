/**
 * TypeScript shapes of the data our backend API returns.
 * Keep these in sync with the backend's `to...Dto` functions.
 */

export type CourseLevel = "beginner" | "intermediate" | "advanced";

export interface CourseProgress {
  completedLessons: number;
  totalLessons: number;
  percent: number;
}

export interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  language: string;
  summary: string;
  level: CourseLevel;
  /** In kobo (₦1 = 100 kobo). 0 = free. */
  price: number;
  currency: "NGN";
  isPublished: boolean;
  moduleCount: number;
  lessonCount: number;
  totalMinutes: number;
}

export interface LessonOutline {
  id: string;
  title: string;
  durationMinutes: number;
  isFreePreview: boolean;
  hasVideo: boolean;
  isCompleted: boolean;
}

export interface ModuleOutline {
  id: string;
  title: string;
  description: string;
  lessons: LessonOutline[];
}

export interface CourseDetail extends CourseSummary {
  description: string;
  modules: ModuleOutline[];
  viewer: {
    isEnrolled: boolean;
    isAdmin: boolean;
    progress: CourseProgress | null;
    lastLessonId: string | null;
    certificateCode: string | null;
  } | null;
}

export interface LessonView {
  course: { id: string; slug: string; title: string; language: string };
  lesson: {
    id: string;
    title: string;
    content: string;
    youtubeVideoId: string | null;
    durationMinutes: number;
    isFreePreview: boolean;
    moduleId: string;
    moduleTitle: string;
    isCompleted: boolean;
    position: number;
    totalLessons: number;
    previousLessonId: string | null;
    nextLessonId: string | null;
  };
  access: "enrolled" | "preview" | "admin";
}

export interface MyCourse extends CourseSummary {
  progress: CourseProgress;
  enrolledAt: string;
  lastAccessedAt: string | null;
  lastLessonId: string | null;
  completedAt: string | null;
}

export interface Dashboard {
  stats: {
    streakDays: number;
    xp: number;
    lessonsCompleted: number;
    lessonsThisWeek: number;
    minutesThisWeek: number;
    coursesEnrolled: number;
    coursesCompleted: number;
    certificates: number;
  };
  dailyGoal: { goalMinutes: number; minutesToday: number };
  activity: { date: string; minutes: number; lessons: number }[];
  courses: MyCourse[];
  continueLearning: { slug: string; title: string; lessonId: string | null; progress: CourseProgress } | null;
  leaderboard: { rank: number; name: string; xp: number; isYou: boolean }[];
}

export interface Certificate {
  code: string;
  recipientName: string;
  courseTitle: string;
  courseLanguage: string;
  issuedAt: string;
  courseId: string;
}

export interface ProgressUpdate {
  progress: CourseProgress;
  certificateCode: string | null;
}

// ── Admin ──────────────────────────────────────────────────────────────────

export interface AdminCourseRow extends CourseSummary {
  enrollmentCount: number;
  updatedAt: string;
}

export interface AdminLesson {
  id: string;
  moduleId: string;
  title: string;
  content: string;
  youtubeVideoId: string | null;
  youtubeUrl: string;
  durationMinutes: number;
  isFreePreview: boolean;
  position: number;
}

export interface AdminModule {
  id: string;
  title: string;
  description: string;
  position: number;
  lessons: AdminLesson[];
}

export interface AdminCourse extends CourseSummary {
  description: string;
  priceNaira: number;
  modules: AdminModule[];
}

export interface AdminStats {
  courses: number;
  published: number;
  learners: number;
  enrollments: number;
  revenueKobo: number;
  certificates: number;
}

export interface AdminStudent {
  userId: string;
  name: string;
  email: string;
  source: "payment" | "free" | "admin";
  enrolledAt: string;
  completedAt: string | null;
  progress: CourseProgress;
}

export interface AdminPayment {
  reference: string;
  amount: number;
  currency: string;
  status: "pending" | "success" | "failed" | "abandoned";
  channel: string | null;
  paidAt: string | null;
  createdAt: string;
  course: string;
  learner: { name: string; email: string } | null;
}

export interface Paginated {
  total: number;
  page: number;
  pageSize: number;
}
