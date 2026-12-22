"use client";

/**
 * Course page: description, curriculum (modules -> lessons), and the access / enroll
 * / continue button depending on who's looking.
 */
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { RichTextContent } from "@/components/course/rich-text-content";
import { YouTubePlaylistPlayer } from "@/components/course/youtube-player";
import { Icon } from "@/components/ui/icon";
import { ErrorState, FormMessage, LoadingState } from "@/components/ui/states";
import { useSession } from "@/lib/auth-client";
import { formatMinutes, formatPrice, pluralize } from "@/lib/format";
import { languageStyle } from "@/lib/languages";
import { useCourse, useEnrollFree, useRedeemAccessCode } from "@/lib/queries";
import type { CourseDetail } from "@/lib/types";

/** The first lesson the learner hasn't completed yet (or the very first lesson). */
function nextLessonId(course: CourseDetail): string | null {
  const lessons = course.modules.flatMap((module) => module.lessons);
  if (course.viewer?.lastLessonId && lessons.some((lesson) => lesson.id === course.viewer?.lastLessonId)) {
    return course.viewer.lastLessonId;
  }
  return (lessons.find((lesson) => !lesson.isCompleted) ?? lessons[0])?.id ?? null;
}

function EnrollPanel({ course }: { course: CourseDetail }) {
  const router = useRouter();
  const { data: session } = useSession();
  const enroll = useEnrollFree(course.slug);
  const redeem = useRedeemAccessCode(course.slug);
  const [accessCode, setAccessCode] = useState("");
  const viewer = course.viewer;
  const startLesson = nextLessonId(course);

  // Signed-out visitors: send them to log in first, then back here.
  if (!session) {
    return (
      <Link className="primary-button wide" href={`/login?next=/courses/${course.slug}`}>
        Sign in to enroll <Icon name="arrow" size={15} />
      </Link>
    );
  }

  if (viewer?.isEnrolled) {
    return (
      <>
        <div className="course-progress-copy">
          <span>Your progress</span>
          <strong>{viewer.progress?.percent ?? 0}%</strong>
        </div>
        <div className="progress-track">
          <span style={{ width: `${viewer.progress?.percent ?? 0}%` }} />
        </div>
        {startLesson ? (
          <Link className="primary-button wide" href={`/courses/${course.slug}/lessons/${startLesson}`}>
            {viewer.progress?.completedLessons ? "Continue learning" : "Start course"} <Icon name="arrow" size={15} />
          </Link>
        ) : null}
        {viewer.certificateCode ? (
          <Link className="ghost-button wide" href={`/certificates/${viewer.certificateCode}`}>
            <Icon name="award" size={15} /> View certificate
          </Link>
        ) : null}
      </>
    );
  }

  const error = enroll.error;
  const whatsappMessage = encodeURIComponent(
    `Hello! I would like to get the access code for ${course.title} (${formatPrice(course.price)}). My AL codelearn account email is ${session.user.email}.`,
  );
  const whatsappUrl = `https://wa.me/2347046378687?text=${whatsappMessage}`;

  function handleRedeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    redeem.mutate(accessCode.trim(), {
      onSuccess: () => setAccessCode(""),
    });
  }

  return (
    <>
      {course.price === 0 ? (
        <button
          type="button"
          className="primary-button wide"
          disabled={enroll.isPending}
          onClick={() =>
            enroll.mutate(course.id, {
              onSuccess: () => startLesson && router.push(`/courses/${course.slug}/lessons/${startLesson}`),
            })
          }
        >
          {enroll.isPending ? "Enrolling..." : "Enroll for free"} <Icon name="arrow" size={15} />
        </button>
      ) : (
        <a className="primary-button wide" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
          Get code <Icon name="arrow" size={15} />
        </a>
      )}
      {course.price > 0 ? (
        <>
          <p className="muted-small center">
            Message us on WhatsApp to arrange payment. After it&apos;s confirmed, you&apos;ll receive a course access code.
          </p>
          <form className="admin-form" onSubmit={handleRedeem}>
            <label className="register-field">
              <span>Already received an access code?</span>
              <input
                value={accessCode}
                onChange={(event) => setAccessCode(event.target.value.toUpperCase())}
                placeholder="CL-XXXX-XXXX-XXXX"
                autoComplete="off"
                maxLength={17}
                required
              />
            </label>
            <button type="submit" className="ghost-button wide" disabled={redeem.isPending}>
              {redeem.isPending ? "Checking code..." : "Unlock this course"}
            </button>
            {redeem.error ? <FormMessage>{redeem.error.message}</FormMessage> : null}
            {redeem.isSuccess && !viewer?.isEnrolled ? (
              <FormMessage tone="success">Code accepted. Your course is unlocked.</FormMessage>
            ) : null}
          </form>
        </>
      ) : null}
      {viewer?.isAdmin ? <p className="muted-small center">You can preview every lesson as an admin.</p> : null}
      {error ? <FormMessage>{error.message}</FormMessage> : null}
    </>
  );
}

export function CourseDetailView() {
  const { slug } = useParams<{ slug: string }>();
  const course = useCourse(slug);

  return (
    <AppShell breadcrumb="Course">
      <div className="page-content">
        {course.isPending ? (
          <LoadingState label="Loading course..." />
        ) : course.isError ? (
          <ErrorState error={course.error} />
        ) : (
          <CourseBody course={course.data} />
        )}
      </div>
    </AppShell>
  );
}

function CourseBody({ course }: { course: CourseDetail }) {
  const style = languageStyle(course.language);
  const canOpenAll = course.viewer?.isEnrolled || course.viewer?.isAdmin;

  return (
    <div className="course-layout">
      <div className="course-main">
        <Link className="back-link" href="/courses">
          <Icon name="back" size={15} /> All courses
        </Link>

        <section className={`course-hero ${style.accent}`}>
          <span className="course-symbol large">{style.mark}</span>
          <div>
            <span className="course-category">
              {course.language.toUpperCase()} · {course.level.toUpperCase()}
              {!course.isPublished ? " · DRAFT" : ""}
            </span>
            <h1>{course.title}</h1>
            <p>{course.summary}</p>
            <div className="course-meta">
              <span>
                <Icon name="book" size={14} /> {pluralize(course.moduleCount, "module")}
              </span>
              <span>
                <Icon name="play" size={14} /> {pluralize(course.lessonCount, "lesson")}
              </span>
              <span>
                <Icon name="clock" size={14} /> {formatMinutes(course.totalMinutes)}
              </span>
              <span>
                <Icon name="award" size={14} /> Certificate
              </span>
            </div>
          </div>
        </section>

        {course.youtubePlaylistId && canOpenAll ? (
          <section className="panel">
            <h2 className="panel-title">Course videos</h2>
            <YouTubePlaylistPlayer playlistId={course.youtubePlaylistId} title={`${course.title} video playlist`} />
          </section>
        ) : null}

        {course.description ? (
          <section className="panel">
            <h2 className="panel-title">About this course</h2>
            <RichTextContent html={course.description} />
          </section>
        ) : null}

        <section className="panel">
          <h2 className="panel-title">Curriculum</h2>
          {course.modules.length === 0 ? <p className="muted-small">Lessons are coming soon.</p> : null}
          <ol className="curriculum">
            {course.modules.map((module, moduleIndex) => (
              <li key={module.id} className="curriculum-module">
                <div className="curriculum-module-head">
                  <span className="studio-step">MODULE {String(moduleIndex + 1).padStart(2, "0")}</span>
                  <h3>{module.title}</h3>
                  {module.description ? <p>{module.description}</p> : null}
                </div>
                <ul>
                  {module.lessons.map((lesson) => {
                    const unlocked = canOpenAll || lesson.isFreePreview;
                    const content = (
                      <>
                        <span className={`lesson-status${lesson.isCompleted ? " done" : ""}`}>
                          <Icon name={lesson.isCompleted ? "check" : unlocked ? "play" : "lock"} size={12} />
                        </span>
                        <span className="lesson-info">
                          <strong>{lesson.title}</strong>
                          <small>
                            {lesson.durationMinutes ? formatMinutes(lesson.durationMinutes) : "Reading"}
                            {lesson.isFreePreview && !canOpenAll ? " · Free preview" : ""}
                          </small>
                        </span>
                      </>
                    );
                    return (
                      <li key={lesson.id}>
                        {unlocked ? (
                          <Link className="curriculum-lesson" href={`/courses/${course.slug}/lessons/${lesson.id}`}>
                            {content}
                            <Icon name="chevron" size={14} />
                          </Link>
                        ) : (
                          <div className="curriculum-lesson locked">{content}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className="course-side">
        <div className="panel sticky-panel">
          <span className="eyebrow">{course.viewer?.isEnrolled ? "ENROLLED" : "FULL ACCESS"}</span>
          <div className="price-big">{course.viewer?.isEnrolled ? "You own this course" : formatPrice(course.price)}</div>
          <EnrollPanel course={course} />
        </div>
      </aside>
    </div>
  );
}
