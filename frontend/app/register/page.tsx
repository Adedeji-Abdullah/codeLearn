"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialButtons } from "@/components/auth/social-buttons";
import { FormMessage } from "@/components/ui/states";
import { signUp } from "@/lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkEmail, setCheckEmail] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError("");

    // better-auth hashes the password and creates the user.
    // `callbackURL` is where the email verification link sends them afterwards.
    const { data, error: signUpError } = await signUp.email({ name: name.trim(), email, password, callbackURL: "/" });
    setIsLoading(false);

    if (signUpError) {
      setError(
        signUpError.status === 429
          ? "Too many attempts. Please wait a minute and try again."
          : (signUpError.message ?? "We couldn't create your account. Please try again."),
      );
      return;
    }

    // If email verification is required there's no session yet - ask them to check email.
    if (!data?.token) {
      setCheckEmail(true);
      return;
    }
    router.push("/");
    router.refresh();
  }

  if (checkEmail) {
    return (
      <AuthLayout kicker="ALMOST THERE" title="Check your email" subtitle={`We sent a verification link to ${email}.`}>
        <p className="register-login">
          Clicked the link already? <Link href="/login">Sign in</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      kicker="START YOUR JOURNEY"
      title="Create your account"
      subtitle="Join thousands of learners building skills, one lesson at a time."
    >
      <form className="register-form" onSubmit={handleSubmit}>
        <label className="register-field">
          <span>Full name</span>
          <input
            name="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter your full name (it goes on your certificates)"
            autoComplete="name"
            maxLength={100}
            required
          />
        </label>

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
          placeholder="At least 8 characters"
          autoComplete="new-password"
        />

        <label className="register-checkbox">
          <input type="checkbox" name="terms" required />
          <span>
            I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>
          </span>
        </label>

        {error ? <FormMessage>{error}</FormMessage> : null}

        <button className="register-submit" type="submit" disabled={isLoading}>
          {isLoading ? "Creating account..." : "Create my account"}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <SocialButtons disabled={isLoading} />

      <p className="register-login">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
