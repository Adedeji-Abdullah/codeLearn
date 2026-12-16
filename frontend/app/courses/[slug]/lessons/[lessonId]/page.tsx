import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { LessonPlayer } from "./lesson-player";

export default function LessonPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LessonPlayer />
    </Suspense>
  );
}
