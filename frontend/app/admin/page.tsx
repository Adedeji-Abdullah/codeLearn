"use client";

/** Admin home: key numbers and the list of all courses (drafts included). */
import Link from "next/link";
import { AdminPage, AdminTabs } from "@/components/admin/admin-guard";
import { Icon } from "@/components/ui/icon";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { formatPrice } from "@/lib/format";
import { useAdminCourses, useAdminStats } from "@/lib/queries";

function AdminDashboard() {
  const stats = useAdminStats();
  const courses = useAdminCourses();

  return (
    <>
      <section className="welcome-row">
        <div>
          <p className="eyebrow">ADMIN</p>
          <h1>Manage courses</h1>
          <p className="welcome-subtitle">Create courses, add modules and lessons, and track your learners.</p>
        </div>
        <Link className="primary-button" href="/admin/courses/new">
          <Icon name="plus" size={15} /> New course
        </Link>
      </section>

      <AdminTabs active="courses" />

      {stats.data ? (
        <section className="stats-grid admin-stats" aria-label="Platform numbers">
          <article className="stat-card">
            <span className="stat-icon stat-violet"><Icon name="book" size={18} /></span>
            <div className="stat-info">
              <span className="stat-label">Courses</span>
              <strong>{stats.data.courses} <small>{stats.data.published} published</small></strong>
            </div>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-yellow"><Icon name="users" size={18} /></span>
            <div className="stat-info">
              <span className="stat-label">Learners</span>
              <strong>{stats.data.learners} <small>{stats.data.enrollments} enrollments</small></strong>
            </div>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-green"><Icon name="card" size={18} /></span>
            <div className="stat-info">
              <span className="stat-label">Revenue</span>
              <strong>{formatPrice(stats.data.revenueKobo).replace("Free", "₦0")} <small>{stats.data.certificates} certificates</small></strong>
            </div>
          </article>
        </section>
      ) : null}

      <section className="section-block">
        {courses.isPending ? (
          <LoadingState />
        ) : courses.isError ? (
          <ErrorState error={courses.error} />
        ) : courses.data.length === 0 ? (
          <EmptyState
            title="No courses yet"
            action={
              <Link className="primary-button" href="/admin/courses/new">
                Create your first course
              </Link>
            }
          >
            Courses you create will be listed here.
          </EmptyState>
        ) : (
          <div className="table-wrap panel">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Language</th>
                  <th>Lessons</th>
                  <th>Price</th>
                  <th>Learners</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {courses.data.map((course) => (
                  <tr key={course.id}>
                    <td>
                      <Link href={`/admin/courses/${course.id}`} className="table-title">
                        {course.title}
                      </Link>
                    </td>
                    <td>{course.language}</td>
                    <td>{course.lessonCount}</td>
                    <td>{formatPrice(course.price)}</td>
                    <td>{course.enrollmentCount}</td>
                    <td>
                      <span className={`status-pill ${course.isPublished ? "status-success" : "status-muted"}`}>
                        {course.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="table-actions">
                      <Link href={`/admin/courses/${course.id}`} aria-label={`Edit ${course.title}`}>
                        <Icon name="edit" size={15} />
                      </Link>
                      <Link href={`/admin/courses/${course.id}/students`} aria-label={`Learners in ${course.title}`}>
                        <Icon name="users" size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default function AdminHomePage() {
  return (
    <AdminPage breadcrumb="Admin">
      <AdminDashboard />
    </AdminPage>
  );
}
