"use client";

/**
 * "Continue with Google / GitHub" buttons. better-auth handles the whole OAuth
 * dance (state, PKCE, callback) - we just call signIn.social().
 */
import { useState } from "react";
import { signIn } from "@/lib/auth-client";
import { FormMessage } from "@/components/ui/states";

type Provider = "google" | "github";

export function SocialButtons({ callbackURL = "/", disabled }: { callbackURL?: string; disabled?: boolean }) {
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState("");

  async function handleClick(provider: Provider) {
    setPending(provider);
    setError("");
    // On success the browser is redirected to Google/GitHub, so we never come back here.
    const { error: signInError } = await signIn.social({ provider, callbackURL, errorCallbackURL: "/auth/error" });
    if (signInError) {
      setError(signInError.message ?? `${provider} sign-in isn't available right now.`);
      setPending(null);
    }
  }

  return (
    <>
      <div className="register-divider">
        <span>OR CONTINUE WITH</span>
      </div>
      <div className="register-socials" aria-label="Social sign in options">
        <button type="button" disabled={disabled || pending !== null} onClick={() => handleClick("google")}>
          <span className="google-mark">G</span>
          {pending === "google" ? "Connecting..." : "Google"}
        </button>
        <button type="button" disabled={disabled || pending !== null} onClick={() => handleClick("github")}>
          <span className="github-mark">⌘</span>
          {pending === "github" ? "Connecting..." : "GitHub"}
        </button>
      </div>
      {error ? <FormMessage>{error}</FormMessage> : null}
    </>
  );
}
