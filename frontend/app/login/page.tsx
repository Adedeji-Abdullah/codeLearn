import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in | AL codelearn" };

export default function LoginPage() {
  // LoginForm reads ?next= from the URL, so it must render inside <Suspense>.
  return (
    <Suspense fallback={<PageLoading />}>
      <LoginForm />
    </Suspense>
  );
}
