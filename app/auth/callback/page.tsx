"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OAuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get("access_token");

    window.history.replaceState(null, "", window.location.pathname);

    if (!accessToken) {
      router.replace("/auth/error");
      return;
    }

    localStorage.setItem("accessToken", accessToken);
    router.replace("/learn");
  }, [router]);

  return (
    <main className="studio-page">
      <div className="studio-loading" role="status" aria-live="polite">
        <span className="studio-loading-spinner" aria-hidden="true" />
        <p>Completing sign-in...</p>
      </div>
    </main>
  );
}
