/**
 * A tiny wrapper around `fetch` for calling our backend API.
 *
 *   const data = await api<{ courses: CourseSummary[] }>("/courses");
 *   await api("/payments/checkout", { method: "POST", body: { courseId } });
 *
 * - Paths are relative to /api (forwarded to the backend by next.config.ts).
 * - The session cookie is sent automatically (same origin).
 * - Non-2xx responses throw an ApiError with the server's message, so you can
 *   show `error.message` to the user directly.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    /** Machine-readable code from the backend, e.g. "NOT_ENROLLED". */
    public readonly code?: string,
    public readonly details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
}

export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const url = new URL(`/api${path}`, window.location.origin);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers: options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      credentials: "same-origin",
      signal: options.signal,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your internet connection.", 0, "NETWORK");
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = data?.error;
    // Show the first field-level problem if the backend sent validation details.
    const detail = error?.details?.[0]?.message;
    throw new ApiError(
      detail ? `${error.message}: ${detail}` : (error?.message ?? "Something went wrong"),
      response.status,
      error?.code,
      error?.details,
    );
  }
  return data as T;
}
