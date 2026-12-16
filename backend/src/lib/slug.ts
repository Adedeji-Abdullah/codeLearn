/**
 * Turns a title into a URL-friendly "slug":  "JavaScript Essentials!" -> "javascript-essentials"
 */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // remove accents: é -> e
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // anything that's not a letter/number becomes "-"
    .replace(/^-+|-+$/g, "") // trim dashes from the ends
    .slice(0, 80) || "course";
}
