"use client";

/** "My learning": every course the learner is enrolled in, with progress. */
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { CourseCard } from "@/components/course/course-card";
import { Icon } from "@/components/ui/icon";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useMyCourses } from "@/lib/queries";

export default function MyCoursesPage() {
  const courses = useMyCourses();
  const inProgress = courses.data?.filter((course) => !course.completedAt) ?? [];
  const completed = courses.data?.filter((course) => course.completedAt) ?? [];

  return (
    <AppShell breadcrumb="My learning">
      <div className="page-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">MY LEARNING</p>
            <h1>Your courses</h1>
            <p className="welcome-subtitle">Everything you&apos;re enrolled in, in one place.</p>
          </div>
        </section>

        {courses.isPending ? (
          <LoadingState label="Loading your courses..." />
        ) : courses.isError ? (
          <ErrorState error={courses.error} />
        ) : courses.data.length === 0 ? (
          <EmptyState
            title="You haven't enrolled in a course yet"
            action={
              <Link className="primary-button" href="/courses">
                Explore courses <Icon name="arrow" size={15} />
              </Link>
            }
          >
            Find a course you like and start learning today.
          </EmptyState>
        ) : (
          <>
            <section className="section-block">
              <div className="section-heading">
                <div>
                  <h2>In progress</h2>
                  <p>{inProgress.length ? "Pick up where you left off." : "Nothing in progress - time for something new?"}</p>
                </div>
              </div>
              <div className="course-grid catalog-grid">
                {inProgress.map((course) => (
                  <CourseCard key={course.id} course={course} progress={course.progress} />
                ))}
              </div>
            </section>

            {completed.length ? (
              <section className="section-block">
                <div className="section-heading">
                  <div>
                    <h2>Completed</h2>
                    <p>Well done! Your certificates are on the Certificates page.</p>
                  </div>
                  <Link className="text-link" href="/certificates">
                    My certificates <Icon name="arrow" size={15} />
                  </Link>
                </div>
                <div className="course-grid catalog-grid">
                  {completed.map((course) => (
                    <CourseCard key={course.id} course={course} progress={course.progress} />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}
