import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { CourseCatalog } from "./course-catalog";

export const metadata: Metadata = { title: "Explore courses | AL codelearn" };

export default function CoursesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CourseCatalog />
    </Suspense>
  );
}
