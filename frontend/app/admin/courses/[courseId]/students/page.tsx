import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { StudentsView } from "./students-view";

export default function AdminStudentsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <StudentsView />
    </Suspense>
  );
}
