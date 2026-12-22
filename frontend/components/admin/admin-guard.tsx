"use client";

/**
 * Shows admin pages only to admins.
 *
 * SECURITY NOTE: this is just for a nice user experience. The REAL protection is
 * on the backend - every /api/admin route checks the role - so even if someone
 * bypassed this component they would get 403 errors and no data.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { useSession } from "@/lib/auth-client";

export function AdminPage({ breadcrumb, children }: { breadcrumb: string; children: ReactNode }) {
  const { data: session, isPending } = useSession();

  return (
    <AppShell breadcrumb={breadcrumb}>
      <div className="page-content">
        {isPending ? (
          <LoadingState />
        ) : session?.user.role !== "admin" ? (
          <EmptyState
            icon="lock"
            title="Admins only"
            action={
              <Link className="ghost-button" href="/">
                Back to dashboard
              </Link>
            }
          >
            You need an admin account to see this page.
          </EmptyState>
        ) : (
          children
        )}
      </div>
    </AppShell>
  );
}

/** Tabs across the top of the admin area. */
export function AdminTabs({ active }: { active: "courses" | "access-codes" }) {
  return (
    <nav className="admin-tabs" aria-label="Admin sections">
      <Link className={active === "courses" ? "active" : ""} href="/admin">
        Courses
      </Link>
      <Link className={active === "access-codes" ? "active" : ""} href="/admin/access-codes">
        Access codes
      </Link>
    </nav>
  );
}
