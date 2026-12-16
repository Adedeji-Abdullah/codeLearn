"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialButtons } from "@/components/auth/social-buttons";
import { FormMessage } from "@/components/ui/states";
import { authClient, signIn } from "@/lib/auth-client";
import { safeRedirectPath } from "@/lib/safe-redirect";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeRedirectPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError("");
    setNotice("");

    // better-auth checks the password and sets the session cookie for us.
    const { error: signInError } = await signIn.email({ email, password });
    setIsLoading(false);

    if (signInError) {
      setNeedsVerification(signInError.code === "EMAIL_NOT_VERIFIED");
      // Deliberately vague: never reveal whether the email exists.
      setError(
        signInError.code === "EMAIL_NOT_VERIFIED"
          ? "Please verify your email first. Check your inbox for the link."
          : signInError.status === 429
            ? "Too many attempts. Please wait a minute and try again."
            : "Invalid email or password.",
      );
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function resendVerification() {
    await authClient.sendVerificationEmail({ email, callbackURL: "/" });
    setNotice("If that account exists, a new verification link is on its way.");
  }

  return (
    <AuthLayout
      kicker="CONTINUE YOUR JOURNEY"
      title="Log into your account"
      subtitle="Join thousands of learners building skills, one lesson at a time."
    >
      <form className="register-form" onSubmit={handleSubmit}>
        <label className="register-field">
          <span>Email address</span>
          <input
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </label>

        <PasswordInput
          label="Password"
          value={password}
          onChange={setPassword}
          placeholder="Enter your password"
          autoComplete="current-password"
        />

        <Link className="register-forgot" href="/forgot-password">
          Forgot your password?
        </Link>

        {error ? <FormMessage>{error}</FormMessage> : null}
        {needsVerification ? (
          <button type="button" className="link-button" onClick={resendVerification}>
            Resend verification email
          </button>
        ) : null}
        {notice ? <FormMessage tone="success">{notice}</FormMessage> : null}

        <button className="register-submit" type="submit" disabled={isLoading}>
          {isLoading ? "Logging in..." : "Log into my account"}
          <span aria-hidden="true">{isLoading ? "…" : "→"}</span>
        </button>
      </form>

      <SocialButtons callbackURL={next} disabled={isLoading} />

      <p className="register-login">
        Don&apos;t have an account? <Link href="/register">Create one</Link>
      </p>
    </AuthLayout>
  );
}
