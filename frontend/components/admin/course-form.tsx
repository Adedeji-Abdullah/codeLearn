"use client";

/**
 * Create / edit form for a course's main details. Used by the "new course" page
 * and the course editor.
 */
import { useState, type FormEvent } from "react";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { FormMessage } from "@/components/ui/states";
import type { CourseLevel } from "@/lib/types";

export interface CourseFormValues {
  title: string;
  language: string;
  summary: string;
  description: string;
  youtubePlaylistUrl: string;
  level: CourseLevel;
  priceNaira: number;
  isPublished: boolean;
}

/** Suggestions for the language field - admins can still type anything. */
const LANGUAGE_SUGGESTIONS = [
  "HTML & CSS", "JavaScript", "TypeScript", "Python", "Django", "Express", "React",
  "AI", "MongoDB", "C", "PHP", "Appwrite", "Tailwind CSS",
];

export function CourseForm({
  initial,
  submitLabel,
  onSubmit,
  isSaving,
  error,
}: {
  initial: CourseFormValues;
  submitLabel: string;
  onSubmit: (values: CourseFormValues) => void;
  isSaving: boolean;
  error?: string;
}) {
  const [values, setValues] = useState(initial);
  const set = <K extends keyof CourseFormValues>(key: K, value: CourseFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <form className="panel admin-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label className="register-field span-2">
          <span>Course title</span>
          <input value={values.title} onChange={(e) => set("title", e.target.value)} minLength={3} maxLength={150} required />
        </label>

        <label className="register-field">
          <span>Programming language</span>
          <input
            value={values.language}
            onChange={(e) => set("language", e.target.value)}
            list="language-suggestions"
            maxLength={50}
            placeholder="e.g. JavaScript"
            required
          />
          <datalist id="language-suggestions">
            {LANGUAGE_SUGGESTIONS.map((language) => (
              <option key={language} value={language} />
            ))}
          </datalist>
        </label>

        <label className="register-field">
          <span>Level</span>
          <select value={values.level} onChange={(e) => set("level", e.target.value as CourseLevel)}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>

        <label className="register-field">
          <span>Price (₦) - use 0 for a free course</span>
          <input
            type="number"
            min={0}
            max={10_000_000}
            step="0.01"
            value={values.priceNaira}
            onChange={(e) => set("priceNaira", Number(e.target.value))}
            required
          />
        </label>

        <label className="register-checkbox publish-toggle">
          <input type="checkbox" checked={values.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
          <span>Published (visible in the catalog)</span>
        </label>

        <label className="register-field span-2">
          <span>Short summary (shown on course cards)</span>
          <input value={values.summary} onChange={(e) => set("summary", e.target.value)} maxLength={300} />
        </label>

        <label className="register-field span-2">
          <span>YouTube playlist URL (shown after code unlock)</span>
          <input
            type="url"
            value={values.youtubePlaylistUrl}
            onChange={(e) => set("youtubePlaylistUrl", e.target.value)}
            placeholder="https://www.youtube.com/playlist?list=..."
            maxLength={300}
          />
        </label>

        <div className="span-2">
          <RichTextEditor label="Full description" value={values.description} onChange={(html) => set("description", html)} />
        </div>
      </div>

      {error ? <FormMessage>{error}</FormMessage> : null}
      <div className="form-actions">
        <button className="primary-button" type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
