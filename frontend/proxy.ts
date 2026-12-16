/**
 * Next.js "proxy" (formerly middleware): runs BEFORE a page renders.
 *
 * If someone opens a members-only page without a session cookie, we send them to
 * /login straight away instead of flashing the page first.
 *
 * SECURITY NOTE: this only checks that a cookie EXISTS - it does not validate it.
 * That's fine, because the real protection is on the backend: every API route
 * checks the session properly (and admin routes check the role).
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request, { cookiePrefix: "codelearn" });
  if (sessionCookie) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  // Remember where they were going so we can send them back after signing in.
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Pages that need a signed-in user. (Certificates at /certificates/<code> stay public.)
  matcher: ["/learn", "/my-courses", "/certificates", "/payments/:path*", "/admin/:path*", "/settings"],
};
