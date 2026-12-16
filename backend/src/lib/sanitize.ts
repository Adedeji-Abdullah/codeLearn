/**
 * Cleans the HTML produced by the admin's rich text editor.
 *
 * SECURITY: lesson descriptions are shown to every learner as HTML. If we saved
 * whatever HTML the browser sent, an attacker who got admin access (or a buggy
 * editor) could store a <script> tag that runs in every learner's browser and
 * steals their session. This is called "stored XSS".
 *
 * So we keep an ALLOW-list of harmless tags/attributes (headings, bold, lists,
 * links, code blocks...) and throw away everything else.
 */
import sanitizeHtml from "sanitize-html";

const options: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "hr", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "mark",
    "blockquote", "ul", "ol", "li", "a", "code", "pre", "span",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    // Tiptap marks code blocks with a language class, e.g. "language-js".
    code: ["class"],
    pre: ["class"],
  },
  allowedClasses: {
    code: [/^language-[a-z0-9-]+$/],
    pre: [/^language-[a-z0-9-]+$/],
  },
  // Only real web and email links - no `javascript:` URLs.
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  transformTags: {
    // Every link opens in a new tab and can't control the page that opened it.
    a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer nofollow" }),
  },
};

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, options).trim();
}

/** Strips ALL html - used to make short plain-text previews. */
export function toPlainText(html: string): string {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim();
}
