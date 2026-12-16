"use client";

/**
 * The lesson player: video + notes on the left, course outline on the right,
 * "Mark as complete" and previous/next navigation at the bottom.
 * Styled like the original Learning Studio page.
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { RichTextContent } from "@/components/course/rich-text-content";
import { YouTubePlayer } from "@/components/course/youtube-player";
import { Icon } from "@/components/ui/icon";
import { ErrorState, FormMessage, LoadingState } from "@/components/ui/states";
import { ApiError } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatMinutes, initials } from "@/lib/format";
import { useCourse, useLesson, useToggleLessonComplete } from "@/lib/queries";

export function LessonPlayer() {
  const { slug, lessonId } = useParams<{ slug: string; lessonId: string }>();
  const { data: session } = useSession();
  const lessonQuery = useLesson(slug, lessonId);
  const courseQuery = useCourse(slug);
  const toggle = useToggleLessonComplete(slug, lessonId);
  const [certificateCode, setCertificateCode] = useState<string | null>(null);

  const notEnrolled = lessonQuery.error instanceof ApiError && lessonQuery.error.code === "NOT_ENROLLED";

  return (
    <main className="studio-page">
      <header className="studio-topbar">
        <Link className="studio-brand" href="/" aria-label="AL codelearn dashboard">
          <span className="studio-brand-mark">&lt;/&gt;</span>
          <span>
            codelearn<span>.</span>
          </span>
        </Link>
        <div className="studio-topbar-right">
          <span className="studio-workspace-label">LESSON PLAYER</span>
          <Link className="studio-back-link" href={`/courses/${slug}`}>
            <Icon name="back" size={16} />
            <span>Back to course</span>
          </Link>
          {session ? <span className="studio-avatar">{initials(session.user.name)}</span> : null}
        </div>
      </header>

      <div className="studio-content">
        {lessonQuery.isPending ? (
          <LoadingState label="Loading lesson..." />
        ) : lessonQuery.isError ? (
          <ErrorState
            error={notEnrolled ? new Error("This lesson is part of a paid course. Enroll to unlock it.") : lessonQuery.error}
            action={
              <Link className="primary-button" href={`/courses/${slug}`}>
                {notEnrolled ? "See enrollment options" : "Back to course"}
              </Link>
            }
          />
        ) : (
          <div className="player-grid">
            <section className="player-main">
              <span className="studio-step">
                {lessonQuery.data.lesson.moduleTitle.toUpperCase()} <i>·</i> LESSON {lessonQuery.data.lesson.position} OF{" "}
                {lessonQuery.data.lesson.totalLessons}
              </span>
              <h1 className="player-title">{lessonQuery.data.lesson.title}</h1>
              {lessonQuery.data.lesson.durationMinutes ? (
                <p className="muted-small">
                  <Icon name="clock" size={12} /> {formatMinutes(lessonQuery.data.lesson.durationMinutes)}
                </p>
              ) : null}

              {lessonQuery.data.lesson.youtubeVideoId ? (
                <YouTubePlayer videoId={lessonQuery.data.lesson.youtubeVideoId} title={lessonQuery.data.lesson.title} />
              ) : null}

              <div className="panel">
                <RichTextContent html={lessonQuery.data.lesson.content} />
                {!lessonQuery.data.lesson.content ? <p className="muted-small">No notes for this lesson.</p> : null}
              </div>

              {lessonQuery.data.access === "preview" ? (
                <div className="editor-note">
                  <span className="note-icon">
                    <Icon name="lock" size={16} />
                  </span>
                  <p>
                    This is a free preview. <Link href={`/courses/${slug}`}>Enroll in the course</Link> to track your progress and get a certificate.
                  </p>
                </div>
              ) : null}

              {certificateCode ? (
                <div className="celebrate-card" role="status">
                  <Icon name="award" size={22} />
                  <div>
                    <strong>Course complete! 🎉</strong>
                    <p>You finished every lesson. Your certificate is ready.</p>
                  </div>
                  <Link className="primary-button" href={`/certificates/${certificateCode}`}>
                    View certificate
                  </Link>
                </div>
              ) : null}

              <div className="player-actions">
                {lessonQuery.data.lesson.previousLessonId ? (
                  <Link className="ghost-button" href={`/courses/${slug}/lessons/${lessonQuery.data.lesson.previousLessonId}`}>
                    <Icon name="back" size={15} /> Previous
                  </Link>
                ) : (
                  <span />
                )}

                {lessonQuery.data.access === "enrolled" ? (
                  <button
                    type="button"
                    className={lessonQuery.data.lesson.isCompleted ? "ghost-button" : "primary-button"}
                    disabled={toggle.isPending}
                    onClick={() =>
                      toggle.mutate(!lessonQuery.data.lesson.isCompleted, {
                        onSuccess: (result) => setCertificateCode(result.certificateCode),
                      })
                    }
                  >
                    <Icon name="check" size={15} />
                    {lessonQuery.data.lesson.isCompleted ? "Completed - undo" : "Mark as complete"}
                  </button>
                ) : null}

                {lessonQuery.data.lesson.nextLessonId ? (
                  <Link className="primary-button" href={`/courses/${slug}/lessons/${lessonQuery.data.lesson.nextLessonId}`}>
                    Next lesson <Icon name="arrow" size={15} />
                  </Link>
                ) : (
                  <span />
                )}
              </div>
              {toggle.error ? <FormMessage>{toggle.error.message}</FormMessage> : null}
            </section>

            <aside className="player-outline panel" aria-label="Course outline">
              <h2 className="panel-title">{lessonQuery.data.course.title}</h2>
              {courseQuery.data?.viewer?.progress ? (
                <>
                  <div className="course-progress-copy">
                    <span>
                      {courseQuery.data.viewer.progress.completedLessons} of {courseQuery.data.viewer.progress.totalLessons} done
                    </span>
                    <strong>{courseQuery.data.viewer.progress.percent}%</strong>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${courseQuery.data.viewer.progress.percent}%` }} />
                  </div>
                </>
              ) : null}
              {courseQuery.data?.modules.map((module) => (
                <div key={module.id} className="outline-module">
                  <h3>{module.title}</h3>
                  {module.lessons.map((lesson) => {
                    const unlocked = courseQuery.data.viewer?.isEnrolled || courseQuery.data.viewer?.isAdmin || lesson.isFreePreview;
                    return unlocked ? (
                      <Link
                        key={lesson.id}
                        href={`/courses/${slug}/lessons/${lesson.id}`}
                        className={`outline-lesson${lesson.id === lessonId ? " current" : ""}`}
                        aria-current={lesson.id === lessonId ? "page" : undefined}
                      >
                        <span className={`lesson-status${lesson.isCompleted ? " done" : ""}`}>
                          <Icon name={lesson.isCompleted ? "check" : "play"} size={10} />
                        </span>
                        {lesson.title}
                      </Link>
                    ) : (
                      <span key={lesson.id} className="outline-lesson locked">
                        <span className="lesson-status">
                          <Icon name="lock" size={10} />
                        </span>
                        {lesson.title}
                      </span>
                    );
                  })}
                </div>
              ))}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
