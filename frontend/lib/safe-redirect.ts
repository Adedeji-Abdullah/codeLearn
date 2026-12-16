/**
 * SECURITY: after login we send people back to the `?next=` page. If we blindly
 * trusted it, an attacker could send a link like /login?next=https://evil.com and
 * bounce users to a fake site ("open redirect"). We only allow paths on our own
 * site: they must start with a single "/".
 */
export function safeRedirectPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
