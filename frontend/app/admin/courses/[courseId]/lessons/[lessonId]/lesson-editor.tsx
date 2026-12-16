"use client";

/**
 * Lesson editor: title, YouTube link (with live preview), duration, free-preview
 * toggle, which module it belongs to, and the lesson notes (rich text).
 */
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminPage } from "@/components/admin/admin-guard";
import { YouTubePlayer } from "@/components/course/youtube-player";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { Icon } from "@/components/ui/icon";
import { ErrorState, FormMessage, LoadingState } from "@/components/ui/states";
import { useAdminCourse, useAdminMutation } from "@/lib/queries";
import type { AdminCourse, AdminLesson } from "@/lib/types";

/** Same idea as the backend's extractYouTubeId - just for the live preview. */
function previewVideoId(url: string): string | null {
  const match = url.trim().match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
  if (match) return match[1]!;
  return /^[A-Za-z0-9_-]{11}$/.test(url.trim()) ? url.trim() : null;
}

function LessonForm({ course, lesson }: { course: AdminCourse; lesson: AdminLesson }) {
  const router = useRouter();
  const save = useAdminMutation(course.id);
  const remove = useAdminMutation(course.id);

  const [title, setTitle] = useState(lesson.title);
  const [youtubeUrl, setYoutubeUrl] = useState(lesson.youtubeUrl);
  const [durationMinutes, setDurationMinutes] = useState(lesson.durationMinutes);
  const [isFreePreview, setIsFreePreview] = useState(lesson.isFreePreview);
  const [moduleId, setModuleId] = useState(lesson.moduleId);
  const [content, setContent] = useState(lesson.content);

  const videoId = previewVideoId(youtubeUrl);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate({
      path: `/admin/lessons/${lesson.id}`,
      method: "PATCH",
      body: { title, youtubeUrl, durationMinutes, isFreePreview, moduleId, content },
    });
  }

  return (
    <form className="editor-columns" onSubmit={handleSubmit}>
      <section className="panel admin-form">
        <label className="register-field">
          <span>Lesson title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} required />
        </label>
        <RichTextEditor label="Lesson notes" value={content} onChange={setContent} placeholder="Explain the lesson, add code examples..." />
      </section>

      <section className="panel admin-form">
        <label className="register-field">
          <span>YouTube video link (optional)</span>
          <input
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            inputMode="url"
          />
        </label>
        {youtubeUrl && !videoId ? <FormMessage>That doesn&apos;t look like a YouTube video link.</FormMessage> : null}
        {videoId ? <YouTubePlayer videoId={videoId} title="Video preview" /> : null}

        <label className="register-field">
          <span>Duration (minutes)</span>
          <input type="number" min={0} max={1000} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
        </label>

        <label className="register-field">
          <span>Module</span>
          <select value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
            {course.modules.map((module) => (
              <option key={module.id} value={module.id}>
                {module.title}
              </option>
            ))}
          </select>
        </label>

        <label className="register-checkbox">
          <input type="checkbox" checked={isFreePreview} onChange={(e) => setIsFreePreview(e.target.checked)} />
          <span>Free preview (anyone can watch this lesson before buying)</span>
        </label>

        {save.error ? <FormMessage>{save.error.message}</FormMessage> : null}
        {save.isSuccess ? <FormMessage tone="success">Lesson saved.</FormMessage> : null}

        <div className="form-actions">
          <button
            type="button"
            className="danger-button"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm(`Delete "${lesson.title}"? Learner progress for it is removed too.`)) {
                remove.mutate({ path: `/admin/lessons/${lesson.id}`, method: "DELETE" }, { onSuccess: () => router.push(`/admin/courses/${course.id}`) });
              }
            }}
          >
            <Icon name="trash" size={14} /> Delete
          </button>
          <button type="submit" className="primary-button" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save lesson"}
          </button>
        </div>
      </section>
    </form>
  );
}

export function LessonEditor() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const course = useAdminCourse(courseId);
  const lesson = course.data?.modules.flatMap((module) => module.lessons).find((item) => item.id === lessonId);

  return (
    <AdminPage breadcrumb="Edit lesson">
      <Link className="back-link" href={`/admin/courses/${courseId}`}>
        <Icon name="back" size={15} /> Back to course
      </Link>
      {course.isPending ? (
        <LoadingState />
      ) : course.isError ? (
        <ErrorState error={course.error} />
      ) : !lesson ? (
        <ErrorState error={new Error("Lesson not found")} />
      ) : (
        <>
          <section className="welcome-row">
            <div>
              <p className="eyebrow">{course.data.title.toUpperCase()}</p>
              <h1>{lesson.title}</h1>
            </div>
          </section>
          {/* `key` makes the form start fresh if we navigate to another lesson. */}
          <LessonForm key={lesson.id} course={course.data} lesson={lesson} />
        </>
      )}
    </AdminPage>
  );
}
