/**
 * Visual identity for each programming language: the little symbol on course
 * cards and the card colour. Any language an admin types that isn't listed here
 * gets a sensible default, so admins can create ANY course.
 */

export type Accent = "mint" | "peach" | "lilac";

interface LanguageStyle {
  mark: string;
  accent: Accent;
}

const styles: Record<string, LanguageStyle> = {
  "html & css": { mark: "</>", accent: "mint" },
  html: { mark: "</>", accent: "mint" },
  css: { mark: "{}", accent: "mint" },
  javascript: { mark: "JS", accent: "peach" },
  typescript: { mark: "TS", accent: "lilac" },
  python: { mark: "Py", accent: "lilac" },
  django: { mark: "DJ", accent: "mint" },
  express: { mark: "Ex", accent: "peach" },
  ai: { mark: "AI", accent: "lilac" },
  mongodb: { mark: "MG", accent: "mint" },
  c: { mark: "C", accent: "lilac" },
  php: { mark: "PHP", accent: "lilac" },
  appwrite: { mark: "AW", accent: "peach" },
  "tailwind css": { mark: "TW", accent: "mint" },
  react: { mark: "Re", accent: "lilac" },
  "ui design": { mark: "✳", accent: "lilac" },
};

const accents: Accent[] = ["mint", "peach", "lilac"];

export function languageStyle(language: string): LanguageStyle {
  const key = language.trim().toLowerCase();
  const known = styles[key];
  if (known) return known;
  // Unknown language: first two letters + a colour picked from the name.
  const hash = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return { mark: language.slice(0, 2).toUpperCase() || "?", accent: accents[hash % accents.length]! };
}
