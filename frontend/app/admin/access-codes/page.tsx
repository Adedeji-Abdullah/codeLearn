"use client";

import { useState } from "react";
import { AdminPage, AdminTabs } from "@/components/admin/admin-guard";
import { EmptyState, ErrorState, FormMessage, LoadingState } from "@/components/ui/states";
import { useAdminCourses, useIssueAccessCode } from "@/lib/queries";

function AccessCodeIssuer() {
  const courses = useAdminCourses();
  const issue = useIssueAccessCode();
  const [courseId, setCourseId] = useState("");
  const [email, setEmail] = useState("");
  const paidCourses = courses.data?.filter((course) => course.isPublished && course.price > 0) ?? [];

  return (
    <section className="panel admin-form">
      <div>
        <h2 className="panel-title">Issue a course access code</h2>
        <p className="muted-small">After confirming payment in WhatsApp, create a one-time code and send it to the learner.</p>
      </div>
      {courses.isPending ? <LoadingState /> : null}
      {courses.isError ? <ErrorState error={courses.error} /> : null}
      {!courses.isPending && !courses.isError ? (
        paidCourses.length === 0 ? (
          <EmptyState title="No paid courses available">Create and publish a paid course before issuing access codes.</EmptyState>
        ) : (
          <form
            className="admin-form"
            onSubmit={(event) => {
              event.preventDefault();
              issue.mutate({ courseId, email });
            }}
          >
            <label className="register-field">
              <span>Course</span>
              <select
                value={courseId}
                onChange={(event) => {
                  setCourseId(event.target.value);
                  issue.reset();
                }}
                required
              >
                <option value="" disabled>Select a course</option>
                {paidCourses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="register-field">
              <span>Learner account email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  issue.reset();
                }}
                placeholder="learner@example.com"
                required
              />
            </label>
            {issue.error ? <FormMessage>{issue.error.message}</FormMessage> : null}
            {issue.data ? (
              <FormMessage tone="success">
                Send this one-time code to {email}: <code>{issue.data.accessCode}</code>
              </FormMessage>
            ) : null}
            <button className="primary-button" type="submit" disabled={issue.isPending}>
              {issue.isPending ? "Creating code..." : "Create access code"}
            </button>
          </form>
        )
      ) : null}
    </section>
  );
}

export default function AdminAccessCodesPage() {
  return (
    <AdminPage breadcrumb="Access codes">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">ADMIN</p>
          <h1>WhatsApp access codes</h1>
          <p className="welcome-subtitle">Confirm the learner&apos;s payment in WhatsApp, then issue a course code to their account.</p>
        </div>
      </section>
      <AdminTabs active="access-codes" />
      <AccessCodeIssuer />
    </AdminPage>
  );
}
