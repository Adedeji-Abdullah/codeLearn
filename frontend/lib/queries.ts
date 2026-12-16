/**
 * Data fetching hooks, built on TanStack Query (https://tanstack.com/query).
 *
 * TanStack Query handles loading states, caching, refetching and errors for us.
 * In a component:
 *
 *   const { data, isPending, error } = useCourse(slug);
 *
 * "Query keys" (the arrays like ["course", slug]) identify cached data. After a
 * change (e.g. completing a lesson) we "invalidate" the related keys so the UI
 * refreshes with fresh data from the server.
 */
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  AdminCourse,
  AdminCourseRow,
  AdminPayment,
  AdminStats,
  AdminStudent,
  Certificate,
  CourseDetail,
  CourseSummary,
  Dashboard,
  LessonView,
  MyCourse,
  Paginated,
  ProgressUpdate,
} from "./types";

// Central list of query keys, so we never mistype one.
export const queryKeys = {
  courses: (filters: { language?: string; search?: string }) => ["courses", filters] as const,
  languages: ["languages"] as const,
  course: (slug: string) => ["course", slug] as const,
  lesson: (slug: string, lessonId: string) => ["lesson", slug, lessonId] as const,
  dashboard: ["me", "dashboard"] as const,
  myCourses: ["me", "courses"] as const,
  myCertificates: ["me", "certificates"] as const,
  certificate: (code: string) => ["certificate", code] as const,
  admin: {
    stats: ["admin", "stats"] as const,
    courses: ["admin", "courses"] as const,
    course: (id: string) => ["admin", "course", id] as const,
    students: (id: string, page: number) => ["admin", "students", id, page] as const,
    payments: (page: number) => ["admin", "payments", page] as const,
  },
};

// ───────────────────────────── Public catalog ──────────────────────────────

export function useCourses(filters: { language?: string; search?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.courses(filters),
    queryFn: () => api<{ courses: CourseSummary[] }>("/courses", { query: filters }).then((r) => r.courses),
  });
}

export function useLanguages() {
  return useQuery({
    queryKey: queryKeys.languages,
    queryFn: () =>
      api<{ languages: { language: string; courseCount: number }[] }>("/courses/languages").then((r) => r.languages),
  });
}

export function useCourse(slug: string) {
  return useQuery({
    queryKey: queryKeys.course(slug),
    queryFn: () => api<{ course: CourseDetail }>(`/courses/${encodeURIComponent(slug)}`).then((r) => r.course),
  });
}

export function useLesson(slug: string, lessonId: string) {
  return useQuery({
    queryKey: queryKeys.lesson(slug, lessonId),
    queryFn: () => api<LessonView>(`/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`),
    // A 403 (not enrolled) won't fix itself by retrying.
    retry: false,
  });
}

export function useCertificate(code: string) {
  return useQuery({
    queryKey: queryKeys.certificate(code),
    queryFn: () => api<{ certificate: Certificate }>(`/certificates/${encodeURIComponent(code)}`).then((r) => r.certificate),
    retry: false,
  });
}

// ───────────────────────────── Signed-in learner ───────────────────────────

export function useDashboard(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard,
    // Send our timezone so "today" and the weekly chart use the learner's local days.
    queryFn: () => api<Dashboard>("/me/dashboard", { query: { tzOffset: new Date().getTimezoneOffset() } }),
    enabled,
  });
}

export function useMyCourses() {
  return useQuery({
    queryKey: queryKeys.myCourses,
    queryFn: () => api<{ courses: MyCourse[] }>("/me/courses").then((r) => r.courses),
  });
}

export function useMyCertificates() {
  return useQuery({
    queryKey: queryKeys.myCertificates,
    queryFn: () => api<{ certificates: Certificate[] }>("/me/certificates").then((r) => r.certificates),
  });
}

/** Marks a lesson complete (or not), then refreshes progress everywhere. */
export function useToggleLessonComplete(slug: string, lessonId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (completed: boolean) =>
      api<ProgressUpdate>(`/lessons/${lessonId}/complete`, { method: completed ? "POST" : "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lesson(slug, lessonId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.course(slug) });
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useEnrollFree(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => api(`/courses/${courseId}/enroll`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.course(slug) });
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

/** Starts a Paystack checkout and sends the browser to Paystack's payment page. */
export function useCheckout() {
  return useMutation({
    mutationFn: (courseId: string) =>
      api<{ authorizationUrl: string; reference: string }>("/payments/checkout", { method: "POST", body: { courseId } }),
    onSuccess: ({ authorizationUrl }) => {
      // Only ever redirect to Paystack's own checkout domain.
      const url = new URL(authorizationUrl);
      if (url.protocol === "https:" && url.hostname.endsWith("paystack.com")) {
        window.location.assign(url.toString());
      } else {
        throw new Error("Unexpected payment page address");
      }
    },
  });
}

// ───────────────────────────────── Admin ───────────────────────────────────

export function useAdminStats() {
  return useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: () => api<{ stats: AdminStats }>("/admin/stats").then((r) => r.stats),
  });
}

export function useAdminCourses() {
  return useQuery({
    queryKey: queryKeys.admin.courses,
    queryFn: () => api<{ courses: AdminCourseRow[] }>("/admin/courses").then((r) => r.courses),
  });
}

export function useAdminCourse(courseId: string) {
  return useQuery({
    queryKey: queryKeys.admin.course(courseId),
    queryFn: () => api<{ course: AdminCourse }>(`/admin/courses/${courseId}`).then((r) => r.course),
  });
}

export function useAdminStudents(courseId: string, page: number) {
  return useQuery({
    queryKey: queryKeys.admin.students(courseId, page),
    queryFn: () => api<{ students: AdminStudent[] } & Paginated>(`/admin/courses/${courseId}/students`, { query: { page } }),
  });
}

export function useAdminPayments(page: number) {
  return useQuery({
    queryKey: queryKeys.admin.payments(page),
    queryFn: () => api<{ payments: AdminPayment[] } & Paginated>("/admin/payments", { query: { page } }),
  });
}

/**
 * Generic admin mutation: runs a request, then refreshes the admin course data.
 * Example: const save = useAdminMutation(courseId); save.mutate({ path: "/admin/modules/1", method: "PATCH", body });
 */
export function useAdminMutation(courseId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: { path: string; method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown }) =>
      api<unknown>(request.path, { method: request.method, body: request.body }),
    onSuccess: () => {
      if (courseId) queryClient.invalidateQueries({ queryKey: queryKeys.admin.course(courseId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.courses });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
      // Learner-facing pages may show the changed course too.
      queryClient.invalidateQueries({ queryKey: ["course"] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });
}
