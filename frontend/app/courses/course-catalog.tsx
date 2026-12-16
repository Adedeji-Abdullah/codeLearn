"use client";

/**
 * The course catalog ("Explore"). Filters live in the URL (?language=...&search=...)
 * so a filtered view can be bookmarked or shared.
 */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { CourseCard } from "@/components/course/course-card";
import { Icon } from "@/components/ui/icon";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { languageStyle } from "@/lib/languages";
import { useCourses, useLanguages } from "@/lib/queries";

export function CourseCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const language = searchParams.get("language") ?? "";
  const search = searchParams.get("search") ?? "";
  const [searchInput, setSearchInput] = useState(search);

  const courses = useCourses({ language: language || undefined, search: search || undefined });
  const languages = useLanguages();

  /** Updates one filter in the URL, keeping the others. */
  function setFilter(key: "language" | "search", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`/courses${params.size ? `?${params}` : ""}`);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilter("search", searchInput.trim());
  }

  return (
    <AppShell breadcrumb="Explore">
      <div className="page-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">EXPLORE</p>
            <h1>Find your next course</h1>
            <p className="welcome-subtitle">Pick a language, enroll, and learn at your own pace.</p>
          </div>
          <form className="search-box catalog-search" role="search" onSubmit={handleSearch}>
            <Icon name="search" size={17} />
            <input
              aria-label="Search courses"
              placeholder="Search by title..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </form>
        </section>

        <div className="filter-chips" role="group" aria-label="Filter by language">
          <button type="button" className={`chip${!language ? " chip-active" : ""}`} onClick={() => setFilter("language", "")}>
            All
          </button>
          {(languages.data ?? []).map((item) => (
            <button
              key={item.language}
              type="button"
              className={`chip${language.toLowerCase() === item.language.toLowerCase() ? " chip-active" : ""}`}
              onClick={() => setFilter("language", item.language)}
            >
              <span className={`chip-mark ${languageStyle(item.language).accent}`}>{languageStyle(item.language).mark}</span>
              {item.language}
              <small>{item.courseCount}</small>
            </button>
          ))}
        </div>

        {search ? (
          <p className="filter-summary">
            Showing results for “{search}” ·{" "}
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setSearchInput("");
                setFilter("search", "");
              }}
            >
              clear
            </button>
          </p>
        ) : null}

        {courses.isPending ? (
          <LoadingState label="Loading courses..." />
        ) : courses.isError ? (
          <ErrorState error={courses.error} />
        ) : courses.data.length === 0 ? (
          <EmptyState
            icon="compass"
            title="No courses found"
            action={
              <Link className="ghost-button" href="/courses">
                See all courses
              </Link>
            }
          >
            Try another language or search term.
          </EmptyState>
        ) : (
          <div className="course-grid catalog-grid">
            {courses.data.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
