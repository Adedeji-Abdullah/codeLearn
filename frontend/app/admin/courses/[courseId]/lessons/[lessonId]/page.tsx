import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { LessonEditor } from "./lesson-editor";

export default function AdminLessonPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LessonEditor />
    </Suspense>
  );
}
