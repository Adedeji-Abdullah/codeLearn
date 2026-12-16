/**
 * Shows HTML written in the admin's rich text editor.
 *
 * SECURITY: `dangerouslySetInnerHTML` is normally risky. It's OK here ONLY
 * because the backend runs every piece of rich text through an allow-list
 * sanitizer (backend/src/lib/sanitize.ts) before saving it. Never use this
 * component for HTML that didn't come from our API.
 */
export function RichTextContent({ html, className = "" }: { html: string; className?: string }) {
  if (!html) return null;
  return <div className={`rich-text ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
