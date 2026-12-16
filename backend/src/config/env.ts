/**
 * Environment configuration.
 *
 * Every setting the server needs comes from environment variables (the `.env`
 * file in development, the hosting dashboard in production). Instead of reading
 * `process.env.SOMETHING` all over the codebase, we read and VALIDATE everything
 * here, once, at startup.
 *
 * Why validate? If a required secret is missing we want the server to refuse to
 * start with a clear message - not to crash later in the middle of a payment.
 *
 * Usage anywhere else:  import { env } from "../config/env.js";
 */
import { z } from "zod";

/** Turns "a, b ,c" into ["a", "b", "c"]. Used for comma-separated lists. */
const commaList = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );

/** Accepts "true"/"false"/"1"/"0" from env vars (which are always strings). */
const booleanFlag = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === "true" || value === "1"));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),

  /** MongoDB connection string, e.g. mongodb://localhost:27017/codelearn */
  MONGO_URL: z.string().min(1, "MONGO_URL is required"),

  /**
   * Secret used by better-auth to sign cookies and tokens.
   * Generate one with:  openssl rand -base64 32
   */
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),

  /**
   * The public URL where the browser reaches the auth routes.
   * Because the frontend proxies /api/* to this server, this is normally the
   * FRONTEND url (e.g. http://localhost:3000). OAuth callback URLs are built
   * from it: {BETTER_AUTH_URL}/api/auth/callback/google
   */
  BETTER_AUTH_URL: z.url(),

  /** Where the Next.js app lives. Used for redirects (payments, emails). */
  FRONTEND_URL: z.url(),

  /** Extra origins allowed to call the API (comma separated). FRONTEND_URL is always allowed. */
  CORS_ORIGINS: commaList,

  // --- OAuth providers (optional: the button simply won't work if not set) ---
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),

  // --- Paystack ---
  /** Secret key from https://dashboard.paystack.com/#/settings/developers (sk_test_... or sk_live_...) */
  PAYSTACK_SECRET_KEY: z.string().startsWith("sk_", "PAYSTACK_SECRET_KEY should start with sk_"),
  PAYSTACK_BASE_URL: z.url().default("https://api.paystack.co"),

  // --- Email (optional). Without SMTP settings, emails are printed to the console in development. ---
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().default("AL codelearn <no-reply@codelearn.local>"),

  /** Require users to verify their email before signing in with a password. Defaults to true in production. */
  REQUIRE_EMAIL_VERIFICATION: booleanFlag,

  /**
   * How many reverse proxies sit in front of this server (Render/Heroku/Nginx = 1).
   * Needed so rate limiting sees the real client IP instead of the proxy's IP.
   */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),

  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  // A line like `SMTP_HOST=` in .env gives an empty string. Treat that as "not set",
  // so optional settings can simply be left blank.
  const raw = Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== ""));
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    // Print every problem at once so you can fix your .env in one go.
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    console.error(`\n❌ Invalid environment configuration:\n${problems}\n\nSee backend/.env.example\n`);
    process.exit(1);
  }
  return result.data;
}

export const env = loadEnv();

export const isProduction = env.NODE_ENV === "production";

/** Every origin (scheme + host + port) the browser may call us from. */
export const allowedOrigins = Array.from(
  new Set([new URL(env.FRONTEND_URL).origin, new URL(env.BETTER_AUTH_URL).origin, ...env.CORS_ORIGINS]),
);

export const requireEmailVerification = env.REQUIRE_EMAIL_VERIFICATION ?? isProduction;
