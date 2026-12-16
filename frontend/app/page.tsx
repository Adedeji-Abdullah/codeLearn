import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { DashboardHome } from "./dashboard-home";

/**
 * Overview page. The dashboard uses the current time (greeting, "today"), which
 * Next.js can't know at build time - so it renders inside <Suspense> and is
 * filled in on each visit.
 */
export default function HomePage() {
  return (
    <Suspense fallback={<PageLoading label="Loading your dashboard..." />}>
      <DashboardHome />
    </Suspense>
  );
}
