import Link from "next/link";

export default function OAuthErrorPage() {
  return (
    <main className="studio-page">
      <div className="studio-loading" role="alert">
        <p>Sign-in could not be completed. Please try again.</p>
        <Link href="/login">Back to sign in</Link>
      </div>
    </main>
  );
}
