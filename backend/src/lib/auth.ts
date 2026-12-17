/**
 * Authentication, powered by better-auth (https://www.better-auth.com).
 *
 * better-auth gives us, out of the box and done securely:
 *   - email + password sign up / sign in (passwords hashed with scrypt)
 *   - Google and GitHub sign in (OAuth) with state + PKCE protection
 *   - sessions stored in MongoDB and sent to the browser as an httpOnly cookie
 *   - email verification and password reset
 *   - rate limiting and CSRF/origin checks on its own routes
 *
 * All of its routes live under /api/auth/* (see app.ts). The frontend talks to
 * them through the better-auth React client (frontend/lib/auth-client.ts).
 *
 * Our own routes (courses, enrollments...) read the session with `getSession()`
 * in middleware/auth.ts.
 */
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { Db } from "mongodb";
import { allowedOrigins, env, isProduction, requireEmailVerification } from "../config/env.js";
import { actionEmail, sendMail } from "./mailer.js";

/** The two kinds of users in the app. Admins create courses. */
export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * Builds the better-auth instance. We pass in the database so tests can use an
 * in-memory MongoDB instead of the real one.
 */
export function createAuth(db: Db) {
  // Only enable a social provider if its keys are configured.
  const socialProviders: Parameters<typeof betterAuth>[0]["socialProviders"] = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET };
  }
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET };
  }

  return betterAuth({
    appName: "AL codelearn",
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,

    // Store users, sessions and accounts in MongoDB (collections: user, session, account, verification).
    // Transactions are off because a single local MongoDB server doesn't support them.
    database: mongodbAdapter(db, { transaction: false }),

    // SECURITY: only these origins may call the auth routes from a browser (blocks CSRF).
    trustedOrigins: allowedOrigins,

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification,
      // Log out every device after a password reset, in case the account was compromised.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendMail({
          to: user.email,
          subject: "Reset your AL codelearn password",
          ...actionEmail({
            name: user.name,
            intro: "Someone asked to reset the password for your account. Click below to choose a new one. The link expires in 1 hour.",
            buttonLabel: "Reset password",
            url,
          }),
        });
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendMail({
          to: user.email,
          subject: "Verify your AL codelearn email",
          ...actionEmail({
            name: user.name,
            intro: "Welcome to AL codelearn! Please confirm your email address.",
            buttonLabel: "Verify email",
            url,
          }),
        });
      },
    },

    socialProviders,

    account: {
      accountLinking: {
        // If someone signs up with email+password and later clicks "Continue with Google"
        // using the same email, link both to one account. better-auth only does this when
        // the provider confirms the email is verified AND the local account's email is
        // verified too - so nobody can hijack an account by pre-registering its email.
        enabled: true,
      },
    },

    user: {
      additionalFields: {
        // SECURITY: `input: false` means a user can NEVER set their own role through
        // the sign-up form. Admins are promoted with `npm run make-admin -- <email>`.
        role: { type: "string", required: false, defaultValue: "user", input: false },
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 7, // sessions last 7 days...
      updateAge: 60 * 60 * 24, // ...and are extended once a day while the user is active
    },

    rateLimit: {
      // Built-in limiter for the auth routes. In-memory is fine for one server;
      // use `storage: "database"` or Redis if you run several instances.
      enabled: env.NODE_ENV !== "test",
      window: 60,
      max: 100,
      customRules: {
        // Slow down password guessing and email spam.
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60 * 5, max: 3 },
        "/send-verification-email": { window: 60 * 5, max: 3 },
      },
    },

    advanced: {
      // Cookies get the `Secure` flag in production (HTTPS only).
      useSecureCookies: isProduction,
      cookiePrefix: "codelearn",
    },

    telemetry: { enabled: false },
  });
}

/** The type of our auth instance - handy for typing function parameters. */
export type Auth = ReturnType<typeof createAuth>;
