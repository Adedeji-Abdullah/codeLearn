"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { FormMessage } from "@/components/ui/states";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    // The email contains a link that ends up on /reset-password?token=...
    await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setIsLoading(false);
    // SECURITY: always show the same message, so nobody can find out which emails have accounts.
    setSent(true);
  }

  return (
    <AuthLayout kicker="NO WORRIES" title="Reset your password" subtitle="Enter your email and we'll send you a reset link.">
      {sent ? (
        <FormMessage tone="success">If an account exists for {email}, a reset link is on its way. It expires in 1 hour.</FormMessage>
      ) : (
        <form className="register-form" onSubmit={handleSubmit}>
          <label className="register-field">
            <span>Email address</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <button className="register-submit" type="submit" disabled={isLoading}>
            {isLoading ? "Sending..." : "Send reset link"}
            <span aria-hidden="true">→</span>
          </button>
        </form>
      )}
      <p className="register-login">
        Remembered it? <Link href="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
