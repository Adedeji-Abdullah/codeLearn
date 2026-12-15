import { createHash, timingSafeEqual } from "node:crypto";

const codeEnvironmentKeys = {
  html: "VIDEO_ACCESS_CODES_HTML_CSS",
  javascript: "VIDEO_ACCESS_CODES_JAVASCRIPT",
  python: "VIDEO_ACCESS_CODES_PYTHON",
  django: "VIDEO_ACCESS_CODES_DJANGO",
  express: "VIDEO_ACCESS_CODES_EXPRESS",
  AI: "VIDEO_ACCESS_CODES_AI",
  mongodb: "VIDEO_ACCESS_CODES_MONGODB",
  C: "VIDEO_ACCESS_CODES_C",
  Php: "VIDEO_ACCESS_CODES_PHP",
  Appwrite: "VIDEO_ACCESS_CODES_APPWRITE",
  TailwindCss: "VIDEO_ACCESS_CODES_TAILWIND_CSS",
} as const;

type LanguageId = keyof typeof codeEnvironmentKeys;

function isLanguageId(value: unknown): value is LanguageId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(codeEnvironmentKeys, value)
  );
}

function hashCode(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  if (
    !isLanguageId(body.language) ||
    typeof body.code !== "string" ||
    body.code.trim().length === 0 ||
    body.code.length > 128
  ) {
    return Response.json({ error: "Enter a valid access code." }, { status: 400 });
  }

  const configuredCodes = process.env[codeEnvironmentKeys[body.language]];
  if (!configuredCodes) {
    return Response.json(
      { error: "Video access codes are not configured." },
      { status: 503 },
    );
  }

  const codes = configuredCodes
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);

  if (codes.length !== 50 || new Set(codes).size !== 50) {
    return Response.json(
      { error: "Video access codes are not configured correctly." },
      { status: 503 },
    );
  }

  const submittedHash = hashCode(body.code.trim().toUpperCase());
  const isValid = codes.some((code) =>
    timingSafeEqual(submittedHash, hashCode(code)),
  );

  if (!isValid) {
    return Response.json({ error: "That access code is not valid." }, { status: 401 });
  }

  return Response.json({ valid: true }, { headers: { "Cache-Control": "no-store" } });
}
