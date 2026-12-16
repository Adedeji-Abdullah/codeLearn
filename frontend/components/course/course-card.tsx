/**
 * The course card from the original dashboard design, now driven by real data.
 * Shows progress when `progress` is given, otherwise price + lesson count.
 */
import Link from "next/link";
import type { CourseProgress, CourseSummary } from "@/lib/types";
import { formatPrice, pluralize } from "@/lib/format";
import { languageStyle } from "@/lib/languages";

export function CourseCard({ course, progress }: { course: CourseSummary; progress?: CourseProgress }) {
  const style = languageStyle(course.language);
  return (
    <article className={`course-card ${style.accent}`}>
      <div className="course-card-top">
        <span className="course-symbol">{style.mark}</span>
        {!progress ? <span className={`price-pill${course.price === 0 ? " price-free" : ""}`}>{formatPrice(course.price)}</span> : null}
      </div>
      <span className="course-category">{course.language.toUpperCase()}</span>
      <h3>
        <Link href={`/courses/${course.slug}`} className="stretched-link">
          {course.title}
        </Link>
      </h3>
      {progress ? (
        <>
          <div className="course-progress-copy">
            <span>
              {progress.completedLessons} of {pluralize(progress.totalLessons, "lesson")}
            </span>
            <strong>{progress.percent}%</strong>
          </div>
          <div className="progress-track">
            <span style={{ width: `${progress.percent}%` }} />
          </div>
        </>
      ) : (
        <div className="course-progress-copy">
          <span>
            {pluralize(course.lessonCount, "lesson")} · {course.level}
          </span>
        </div>
      )}
    </article>
  );
}
