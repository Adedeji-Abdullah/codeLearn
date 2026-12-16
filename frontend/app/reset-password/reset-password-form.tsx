"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { FormMessage } from "@/components/ui/states";
import { authClient } from "@/lib/auth-client";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // better-auth puts the one-time token in the URL (or an error if the link expired).
  const token = searchParams.get("token");
  const linkError = searchParams.get("error");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setIsLoading(true);
    const { error: resetError } = await authClient.resetPassword({ newPassword: password, token: token ?? "" });
    setIsLoading(false);
    if (resetError) {
      setError(resetError.message ?? "This reset link is invalid or has expired.");
      return;
    }
    router.push("/login");
  }

  if (!token || linkError) {
    return (
      <AuthLayout kicker="LINK EXPIRED" title="This link doesn't work" subtitle="Reset links expire after 1 hour and can only be used once.">
        <p className="register-login">
          <Link href="/forgot-password">Request a new link</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout kicker="ALMOST DONE" title="Choose a new password" subtitle="You'll be signed out of your other devices.">
      <form className="register-form" onSubmit={handleSubmit}>
        <PasswordInput label="New password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="At least 8 characters" />
        <PasswordInput label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Type it again" />
        {error ? <FormMessage>{error}</FormMessage> : null}
        <button className="register-submit" type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Save new password"}
          <span aria-hidden="true">→</span>
        </button>
      </form>
    </AuthLayout>
  );
}
