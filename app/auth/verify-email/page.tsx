"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "https://codelearn-z8ow.onrender.com";

export default function VerifyEmailPage() {
  const [statusMessage, setStatusMessage] = useState("Verifying your email...")
  const [isVerified, setIsVerified] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) {
      return
    }
    started.current = true

    const verify = async () => {
      const token = new URLSearchParams(window.location.hash.slice(1)).get("token")
      window.history.replaceState(null, "", window.location.pathname)

      if (!token) {
        await Promise.resolve()
        setStatusMessage("This verification link is invalid or expired.")
        return
      }

      try {
        const response = await fetch(`${apiBaseUrl}/verify-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message ?? "Unable to verify your email.")
        }
        setIsVerified(true)
        setStatusMessage(data.message)
      } catch (error: unknown) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to verify your email.")
      }
    }

    void verify()
  }, [])

  return (
    <main className="studio-page">
      <div className="studio-loading" role="status" aria-live="polite">
        <p>{statusMessage}</p>
        <Link href="/login">{isVerified ? "Go to sign in" : "Return to sign in"}</Link>
      </div>
    </main>
  )
}
