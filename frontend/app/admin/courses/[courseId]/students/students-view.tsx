"use client";

/** Learners enrolled in a course, their progress, and a form to grant free access. */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminPage } from "@/components/admin/admin-guard";
import { Pagination } from "@/components/admin/pagination";
import { Icon } from "@/components/ui/icon";
import { EmptyState, ErrorState, FormMessage, LoadingState } from "@/components/ui/states";
import { formatDate } from "@/lib/format";
import { useAdminCourse, useAdminMutation, useAdminStudents } from "@/lib/queries";

const sourceLabel = { access_code: "WhatsApp access code", payment: "Paid", free: "Free course", admin: "Granted by admin" } as const;

export function StudentsView() {
  const { courseId } = useParams<{ courseId: string }>();
  const [page, setPage] = useState(1);
  const [email, setEmail] = useState("");
  const course = useAdminCourse(courseId);
  const students = useAdminStudents(courseId, page);
  const grant = useAdminMutation(courseId);
  const queryClient = useQueryClient();

  function handleGrant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    grant.mutate(
      { path: `/admin/courses/${courseId}/students`, method: "POST", body: { email } },
      {
        onSuccess: () => {
          setEmail("");
          queryClient.invalidateQueries({ queryKey: ["admin", "students", courseId] });
        },
      },
    );
  }

  return (
    <AdminPage breadcrumb="Learners">
      <Link className="back-link" href={`/admin/courses/${courseId}`}>
        <Icon name="back" size={15} /> Back to course
      </Link>
      <section className="welcome-row">
        <div>
          <p className="eyebrow">LEARNERS</p>
          <h1>{course.data?.title ?? "Course"}</h1>
          <p className="welcome-subtitle">{students.data ? `${students.data.total} enrolled` : " "}</p>
        </div>
      </section>

      <form className="panel inline-add grant-form" onSubmit={handleGrant}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="learner@example.com" aria-label="Learner email" required />
        <button type="submit" className="primary-button" disabled={grant.isPending}>
          Give free access
        </button>
      </form>
      {grant.error ? <FormMessage>{grant.error.message}</FormMessage> : null}
      {grant.isSuccess ? <FormMessage tone="success">Access granted.</FormMessage> : null}

      {students.isPending ? (
        <LoadingState />
      ) : students.isError ? (
        <ErrorState error={students.error} />
      ) : students.data.students.length === 0 ? (
        <EmptyState icon="users" title="No learners yet">
          When people enroll, they&apos;ll show up here.
        </EmptyState>
      ) : (
        <>
          <div className="table-wrap panel">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Access</th>
                  <th>Enrolled</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {students.data.students.map((student) => (
                  <tr key={student.userId}>
                    <td>
                      <strong>{student.name}</strong>
                      <small className="table-sub">{student.email}</small>
                    </td>
                    <td>{sourceLabel[student.source]}</td>
                    <td>{formatDate(student.enrolledAt)}</td>
                    <td className="table-progress">
                      <div className="progress-track">
                        <span style={{ width: `${student.progress.percent}%` }} />
                      </div>
                      <small>
                        {student.progress.percent}%{student.completedAt ? " · Completed" : ""}
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={students.data.pageSize} total={students.data.total} onChange={setPage} />
        </>
      )}
    </AdminPage>
  );
}
