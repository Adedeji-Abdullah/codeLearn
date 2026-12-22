"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminPage } from "@/components/admin/admin-guard";
import { CourseForm, type CourseFormValues } from "@/components/admin/course-form";
import { Icon } from "@/components/ui/icon";
import { useAdminMutation } from "@/lib/queries";

const emptyCourse: CourseFormValues = {
  title: "",
  language: "",
  summary: "",
  description: "",
  youtubePlaylistUrl: "",
  level: "beginner",
  priceNaira: 0,
  isPublished: false,
};

export default function NewCoursePage() {
  const router = useRouter();
  const create = useAdminMutation();

  return (
    <AdminPage breadcrumb="New course">
      <Link className="back-link" href="/admin">
        <Icon name="back" size={15} /> All courses
      </Link>
      <section className="welcome-row">
        <div>
          <p className="eyebrow">NEW COURSE</p>
          <h1>Create a course</h1>
          <p className="welcome-subtitle">Start with the basics. You&apos;ll add modules and lessons on the next screen.</p>
        </div>
      </section>
      <CourseForm
        initial={emptyCourse}
        submitLabel="Create course"
        isSaving={create.isPending}
        error={create.error?.message}
        onSubmit={(values) =>
          create.mutate(
            { path: "/admin/courses", method: "POST", body: values },
            { onSuccess: (data) => router.push(`/admin/courses/${(data as { course: { id: string } }).course.id}`) },
          )
        }
      />
    </AdminPage>
  );
}
