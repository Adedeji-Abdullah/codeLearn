"use client";

/**
 * Account settings: change your display name (it's printed on certificates) and
 * your password. Both are handled by better-auth.
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/app-shell";
import { PasswordInput } from "@/components/auth/password-input";
import { Icon } from "@/components/ui/icon";
import { FormMessage, LoadingState } from "@/components/ui/states";
import { authClient, useSession } from "@/lib/auth-client";

function ProfileForm({ initialName, email }: { initialName: string; email: string }) {
  const [name, setName] = useState(initialName);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const { error } = await authClient.updateUser({ name: name.trim() });
    setSaving(false);
    setStatus(error ? { tone: "error", text: error.message ?? "Couldn't save." } : { tone: "success", text: "Profile saved." });
  }

  return (
    <form className="panel settings-form" onSubmit={handleSubmit}>
      <h2 className="panel-title">Profile</h2>
      <label className="register-field">
        <span>Full name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required />
      </label>
      <p className="muted-small">This is the name printed on new certificates.</p>
      <label className="register-field">
        <span>Email</span>
        <input value={email} disabled />
      </label>
      {status ? <FormMessage tone={status.tone}>{status.text}</FormMessage> : null}
      <button type="submit" className="primary-button" disabled={saving}>
        {saving ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}

function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    setSaving(false);
    if (error) {
      setStatus({ tone: "error", text: error.message ?? "Couldn't change password." });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setStatus({ tone: "success", text: "Password changed. Other devices were signed out." });
  }

  return (
    <form className="panel settings-form" onSubmit={handleSubmit}>
      <h2 className="panel-title">Password</h2>
      <p className="muted-small">Signed up with Google or GitHub? Use “Forgot password” on the sign-in page to set one.</p>
      <PasswordInput label="Current password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
      <PasswordInput label="New password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" placeholder="At least 8 characters" />
      {status ? <FormMessage tone={status.tone}>{status.text}</FormMessage> : null}
      <button type="submit" className="primary-button" disabled={saving}>
        {saving ? "Saving..." : "Change password"}
      </button>
    </form>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session, isPending } = useSession();

  async function handleSignOut() {
    await authClient.signOut();
    queryClient.clear();
    router.push("/login");
  }

  return (
    <AppShell breadcrumb="Settings">
      <div className="page-content narrow-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">ACCOUNT</p>
            <h1>Settings</h1>
          </div>
          <button type="button" className="ghost-button" onClick={handleSignOut}>
            <Icon name="logout" size={15} /> Sign out
          </button>
        </section>
        {isPending || !session ? (
          <LoadingState />
        ) : (
          <div className="settings-grid">
            <ProfileForm initialName={session.user.name} email={session.user.email} />
            <PasswordForm />
          </div>
        )}
      </div>
    </AppShell>
  );
}
