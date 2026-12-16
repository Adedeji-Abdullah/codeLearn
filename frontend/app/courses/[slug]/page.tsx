import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { CourseDetailView } from "./course-detail";

export default function CoursePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CourseDetailView />
    </Suspense>
  );
}
