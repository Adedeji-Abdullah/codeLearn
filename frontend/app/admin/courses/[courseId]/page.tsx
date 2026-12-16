import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { CourseEditor } from "./course-editor";

export default function AdminCoursePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CourseEditor />
    </Suspense>
  );
}
