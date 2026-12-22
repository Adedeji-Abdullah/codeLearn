"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "https://codelearn-z8ow.onrender.com";


function EyeIcon({ hidden }: { hidden: boolean }) {

  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {hidden ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.8 5.3A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a16 16 0 0 1-2.1 3.2M6.6 6.6C4.3 8.2 3 12 3 12s3.5 7 9 7c1 0 2-.2 2.8-.6" />
        </>
      ) : (
        <>
          <path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isResendingVerification, setIsResendingVerification] = useState(false)
  const [needsVerification, setNeedsVerification] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")
  const [oauthProvider, setOauthProvider] = useState<"google" | "github" | null>(null)

  const router = useRouter()

  const handleOAuthSignIn = (provider: "google" | "github") => {
    setOauthProvider(provider)
    // OAuth needs a full-page redirect to the API's provider authorization endpoint.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`${apiBaseUrl}/auth/${provider}`)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true)
    setStatusMessage("")
    setNeedsVerification(false)
    try {
      const resp = await fetch(`${apiBaseUrl}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email,
          password: password,
        }),
      });
      if(resp.ok){
      const data = await resp.json()
      localStorage.setItem("accessToken", data.accessToken)
      router.push("/learn")
      } else {
        const data = await resp.json()
        setStatusMessage(data.message ?? "Unable to log in. Please check your details.")
        setNeedsVerification(data.code === "email_not_verified")
      }
    } catch {
      setStatusMessage("Unable to reach the sign-in service. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleResendVerification = async () => {
    setIsResendingVerification(true)
    setStatusMessage("")
    try {
      const resp = await fetch(`${apiBaseUrl}/resend-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await resp.json()
      setStatusMessage(data.message ?? "Unable to resend the verification email.")
    } catch {
      setStatusMessage("Unable to reach the email service. Please try again.")
    } finally {
      setIsResendingVerification(false)
    }
  }


  return (
    <main className="register-page">
      <section className="register-form-side" aria-label="Create account">
        <Link className="register-brand" href="/" aria-label="AL codelearn home">
          <span className="register-brand-mark">&lt;/&gt;</span>
          <span>AL codelearn<span>.</span></span>
        </Link>

        <div className="register-form-wrap">
          <div className="register-heading">
            <span className="register-kicker">CONTINUE YOUR JOURNEY</span>
            <h1>Log into your account</h1>
            <p>Join thousands of learners building skills, one lesson at a time.</p>
          </div>

          <form className="register-form" onSubmit={handleSubmit}>

            <label className="register-field">
              <span>Email address</span>
              <input name="email" type="email" onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
            </label>

            <label className="register-field">
              <span>Password</span>
              <span className="register-password-wrap">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Use your existing password password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="register-password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <EyeIcon hidden={!showPassword} />
                </button>
              </span>
            </label>

            <button className="register-submit" type="submit" disabled={isLoading || oauthProvider !== null}>
              {isLoading ? "Logging in..." : "Log into my account"}
              <span aria-hidden="true">{isLoading ? "…" : "→"}</span>
            </button>
            {statusMessage && <p aria-live="polite">{statusMessage}</p>}
            {needsVerification && (
              <button type="button" disabled={isResendingVerification} onClick={handleResendVerification}>
                {isResendingVerification ? "Sending..." : "Resend verification email"}
              </button>
            )}
          </form>

          <div className="register-divider"><span>OR CONTINUE WITH</span></div>

          <div className="register-socials" aria-label="Social sign up options">
            <button type="button" disabled={isLoading || oauthProvider !== null} onClick={() => handleOAuthSignIn("google")}>
              <span className="google-mark">G</span>
              {oauthProvider === "google" ? "Connecting..." : "Google"}
            </button>
            <button type="button" disabled={isLoading || oauthProvider !== null} onClick={() => handleOAuthSignIn("github")}>
              <span className="github-mark">⌘</span>
              {oauthProvider === "github" ? "Connecting..." : "GitHub"}
            </button>
          </div>

          <p className="register-login">Don&apos;t have an account? <Link href="/login">Sign in</Link></p>
        </div>
      </section>

      <aside className="register-preview" aria-label="Learning platform preview">
        <div className="register-preview-glow register-glow-one" />
        <div className="register-preview-glow register-glow-two" />

        <div className="register-preview-copy">
          <span className="register-preview-kicker"><span /> BUILT FOR YOUR NEXT STEP</span>
          <h2>Learn today.<br /><em>Build tomorrow.</em></h2>
          <p>Turn curiosity into practical skills with focused lessons and hands-on projects.</p>
        </div>

        <div className="register-visual" aria-hidden="true">
          <div className="register-window">
            <div className="register-window-bar">
              <div><span /><span /><span /></div>
              <small>lesson.js</small>
              <span className="register-window-menu">•••</span>
            </div>
            <div className="register-code">
              <span><b>01</b><i>const</i> learner = {"{"}</span>
              <span><b>02</b>&nbsp;&nbsp;name: <strong>&quot;You&quot;</strong>,</span>
              <span><b>03</b>&nbsp;&nbsp;goal: <strong>&quot;Keep growing&quot;</strong></span>
              <span><b>04</b>{"}"};</span>
              <span><b>05</b></span>
              <span><b>06</b><i>learn</i>(learner);<em>▍</em></span>
            </div>
          </div>

          <div className="register-progress-card">
            <div className="register-progress-head">
              <span className="register-progress-icon">JS</span>
              <div><small>THIS WEEK</small><strong>Lesson progress</strong></div>
              <span className="register-progress-percent">68%</span>
            </div>
            <div className="register-progress-track"><span /></div>
          </div>

          <div className="register-streak-card">
            <span className="register-streak-flame">✦</span>
            <div><strong>12 day</strong><small>learning streak</small></div>
          </div>
        </div>

        <div className="register-preview-quote">
          <span>“</span>
          <p>The best way to learn is to build something you care about.</p>
        </div>
      </aside>
    </main>
  );
}