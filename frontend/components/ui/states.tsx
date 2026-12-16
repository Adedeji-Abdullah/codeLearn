/**
 * Reusable "something is happening" UI: loading spinners, error boxes and empty
 * states, so every page handles these cases the same way.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { Icon, type IconName } from "./icon";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="studio-loading" role="status" aria-live="polite">
      <span className="studio-loading-spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

/** Full-screen loading, used as the Suspense fallback for whole pages. */
export function PageLoading({ label }: { label?: string }) {
  return (
    <main className="studio-page">
      <LoadingState label={label} />
    </main>
  );
}

export function ErrorState({ error, action }: { error: unknown; action?: ReactNode }) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  const notFound = error instanceof ApiError && error.status === 404;
  return (
    <div className="state-card" role="alert">
      <span className="state-icon state-icon-error">
        <Icon name={notFound ? "compass" : "x"} size={20} />
      </span>
      <h2>{notFound ? "We couldn't find that" : "Something went wrong"}</h2>
      <p>{message}</p>
      {action ?? (
        <Link className="ghost-button" href="/">
          Back to dashboard
        </Link>
      )}
    </div>
  );
}

export function EmptyState({
  icon = "book",
  title,
  children,
  action,
}: {
  icon?: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="state-card">
      <span className="state-icon">
        <Icon name={icon} size={20} />
      </span>
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

/** Small inline message under forms. */
export function FormMessage({ tone = "error", children }: { tone?: "error" | "success"; children: ReactNode }) {
  return (
    <p className={`form-message form-message-${tone}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
