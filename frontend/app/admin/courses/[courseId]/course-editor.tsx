"use client";

/**
 * Course editor: edit the course details, and build the curriculum
 *   Course -> Modules -> Lessons
 * Modules and lessons can be added, renamed, reordered (↑ ↓) and deleted.
 * Click a lesson to open the full lesson editor (video + rich text notes).
 */
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminPage } from "@/components/admin/admin-guard";
import { CourseForm } from "@/components/admin/course-form";
import { Icon } from "@/components/ui/icon";
import { ErrorState, FormMessage, LoadingState } from "@/components/ui/states";
import { formatMinutes } from "@/lib/format";
import { useAdminCourse, useAdminMutation } from "@/lib/queries";
import type { AdminCourse, AdminModule } from "@/lib/types";

/** Returns a copy of `ids` with the item at `index` moved one step up or down. */
function move(ids: string[], index: number, direction: -1 | 1): string[] {
  const next = [...ids];
  const target = index + direction;
  if (target < 0 || target >= next.length) return ids;
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

function AddForm({ placeholder, buttonLabel, onAdd }: { placeholder: string; buttonLabel: string; onAdd: (title: string) => void }) {
  const [title, setTitle] = useState("");
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim());
    setTitle("");
  }
  return (
    <form className="inline-add" onSubmit={handleSubmit}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={placeholder} maxLength={150} aria-label={placeholder} />
      <button type="submit" className="ghost-button">
        <Icon name="plus" size={14} /> {buttonLabel}
      </button>
    </form>
  );
}

function ModuleCard({
  course,
  module,
  index,
  mutate,
}: {
  course: AdminCourse;
  module: AdminModule;
  index: number;
  mutate: ReturnType<typeof useAdminMutation>["mutate"];
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(module.title);
  const moduleIds = course.modules.map((m) => m.id);
  const lessonIds = module.lessons.map((l) => l.id);

  return (
    <li className="builder-module">
      <div className="builder-module-head">
        <span className="studio-step">MODULE {String(index + 1).padStart(2, "0")}</span>
        {editing ? (
          <form
            className="inline-add"
            onSubmit={(event) => {
              event.preventDefault();
              mutate({ path: `/admin/modules/${module.id}`, method: "PATCH", body: { title } }, { onSuccess: () => setEditing(false) });
            }}
          >
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} aria-label="Module title" autoFocus />
            <button type="submit" className="ghost-button">Save</button>
          </form>
        ) : (
          <h3>{module.title}</h3>
        )}
        <div className="row-actions">
          <button type="button" aria-label="Move module up" disabled={index === 0}
            onClick={() => mutate({ path: `/admin/courses/${course.id}/modules/order`, method: "PUT", body: { ids: move(moduleIds, index, -1) } })}>
            <Icon name="up" size={14} />
          </button>
          <button type="button" aria-label="Move module down" disabled={index === moduleIds.length - 1}
            onClick={() => mutate({ path: `/admin/courses/${course.id}/modules/order`, method: "PUT", body: { ids: move(moduleIds, index, 1) } })}>
            <Icon name="down" size={14} />
          </button>
          <button type="button" aria-label="Rename module" onClick={() => setEditing((v) => !v)}>
            <Icon name="edit" size={14} />
          </button>
          <button type="button" aria-label="Delete module" className="danger"
            onClick={() => {
              if (window.confirm(`Delete "${module.title}" and its ${module.lessons.length} lesson(s)? Learner progress for them is removed too.`)) {
                mutate({ path: `/admin/modules/${module.id}`, method: "DELETE" });
              }
            }}>
            <Icon name="trash" size={14} />
          </button>
        </div>
      </div>

      <ul className="builder-lessons">
        {module.lessons.map((lesson, lessonIndex) => (
          <li key={lesson.id} className="builder-lesson">
            <Link href={`/admin/courses/${course.id}/lessons/${lesson.id}`} className="builder-lesson-link">
              <span className="lesson-status">
                <Icon name={lesson.youtubeVideoId ? "play" : "book"} size={10} />
              </span>
              <span>
                <strong>{lesson.title}</strong>
                <small>
                  {lesson.durationMinutes ? formatMinutes(lesson.durationMinutes) : "No duration"}
                  {lesson.youtubeVideoId ? " · Video" : " · No video"}
                  {lesson.isFreePreview ? " · Free preview" : ""}
                </small>
              </span>
            </Link>
            <div className="row-actions">
              <button type="button" aria-label="Move lesson up" disabled={lessonIndex === 0}
                onClick={() => mutate({ path: `/admin/modules/${module.id}/lessons/order`, method: "PUT", body: { ids: move(lessonIds, lessonIndex, -1) } })}>
                <Icon name="up" size={14} />
              </button>
              <button type="button" aria-label="Move lesson down" disabled={lessonIndex === lessonIds.length - 1}
                onClick={() => mutate({ path: `/admin/modules/${module.id}/lessons/order`, method: "PUT", body: { ids: move(lessonIds, lessonIndex, 1) } })}>
                <Icon name="down" size={14} />
              </button>
              <Link href={`/admin/courses/${course.id}/lessons/${lesson.id}`} aria-label="Edit lesson">
                <Icon name="edit" size={14} />
              </Link>
            </div>
          </li>
        ))}
      </ul>

      <AddForm
        placeholder="New lesson title"
        buttonLabel="Add lesson"
        onAdd={(lessonTitle) => mutate({ path: `/admin/modules/${module.id}/lessons`, method: "POST", body: { title: lessonTitle } })}
      />
    </li>
  );
}

function Editor({ course }: { course: AdminCourse }) {
  const router = useRouter();
  const saveDetails = useAdminMutation(course.id);
  const curriculum = useAdminMutation(course.id);
  const removeCourse = useAdminMutation(course.id);

  return (
    <>
      <Link className="back-link" href="/admin">
        <Icon name="back" size={15} /> All courses
      </Link>
      <section className="welcome-row">
        <div>
          <p className="eyebrow">{course.isPublished ? "PUBLISHED" : "DRAFT"} · {course.language.toUpperCase()}</p>
          <h1>{course.title}</h1>
          <p className="welcome-subtitle">
            {course.moduleCount} modules · {course.lessonCount} lessons · {formatMinutes(course.totalMinutes)}
          </p>
        </div>
        <div className="row-actions wide-actions">
          <Link className="ghost-button" href={`/courses/${course.slug}`}>
            <Icon name="eye" size={15} /> Preview
          </Link>
          <Link className="ghost-button" href={`/admin/courses/${course.id}/students`}>
            <Icon name="users" size={15} /> Learners
          </Link>
        </div>
      </section>

      <div className="editor-columns">
        <section>
          <h2 className="panel-title">Curriculum</h2>
          <ol className="builder">
            {course.modules.map((module, index) => (
              <ModuleCard key={module.id} course={course} module={module} index={index} mutate={curriculum.mutate} />
            ))}
          </ol>
          <div className="panel">
            <AddForm
              placeholder="New module title, e.g. Getting started"
              buttonLabel="Add module"
              onAdd={(title) => curriculum.mutate({ path: `/admin/courses/${course.id}/modules`, method: "POST", body: { title } })}
            />
          </div>
          {curriculum.error ? <FormMessage>{curriculum.error.message}</FormMessage> : null}
        </section>

        <section>
          <h2 className="panel-title">Course details</h2>
          <CourseForm
            // Remount the form with fresh values after each save.
            key={`${course.title}-${course.priceNaira}-${course.isPublished}-${course.youtubePlaylistUrl}`}
            initial={{
              title: course.title,
              language: course.language,
              summary: course.summary,
              description: course.description,
              youtubePlaylistUrl: course.youtubePlaylistUrl,
              level: course.level,
              priceNaira: course.priceNaira,
              isPublished: course.isPublished,
            }}
            submitLabel="Save changes"
            isSaving={saveDetails.isPending}
            error={saveDetails.error?.message}
            onSubmit={(values) => saveDetails.mutate({ path: `/admin/courses/${course.id}`, method: "PATCH", body: values })}
          />
          {saveDetails.isSuccess ? <FormMessage tone="success">Saved.</FormMessage> : null}

          <div className="panel danger-zone">
            <h3>Delete course</h3>
            <p className="muted-small">Only possible while nobody is enrolled. Otherwise, unpublish it instead.</p>
            <button
              type="button"
              className="danger-button"
              disabled={removeCourse.isPending}
              onClick={() => {
                if (window.confirm(`Delete "${course.title}" permanently? This cannot be undone.`)) {
                  removeCourse.mutate({ path: `/admin/courses/${course.id}`, method: "DELETE" }, { onSuccess: () => router.push("/admin") });
                }
              }}
            >
              <Icon name="trash" size={14} /> Delete course
            </button>
            {removeCourse.error ? <FormMessage>{removeCourse.error.message}</FormMessage> : null}
          </div>
        </section>
      </div>
    </>
  );
}

export function CourseEditor() {
  const { courseId } = useParams<{ courseId: string }>();
  const course = useAdminCourse(courseId);
  return (
    <AdminPage breadcrumb="Edit course">
      {course.isPending ? <LoadingState /> : course.isError ? <ErrorState error={course.error} /> : <Editor course={course.data} />}
    </AdminPage>
  );
}
