"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";

export function ResetPasswordForm({ token, minLength }: { token: string; minLength: number }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirm") ?? "")) {
      setError("The passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not reset the password.");
      setDone(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reset the password.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full border border-neutral-700 bg-neutral-950 px-3 py-3 text-sm outline-none focus:border-yellow-400";

  return (
    <main className="min-h-screen grid place-items-center bg-neutral-950 px-4 text-neutral-100">
      <div className="w-full max-w-sm space-y-5 border border-neutral-800 bg-neutral-900 p-6">
        <KeyRound className="h-8 w-8 text-yellow-400" />
        <h1 className="text-2xl font-black uppercase">New admin password</h1>
        {done ? (
          <>
            <p className="text-sm text-emerald-400">Password changed. Every existing admin session has been signed out.</p>
            <Link href="/admin/login" className="block w-full bg-yellow-400 py-3 text-center text-xs font-black uppercase text-neutral-950">
              Go to login
            </Link>
          </>
        ) : !token ? (
          <>
            <p className="text-sm text-red-400">This reset link is missing its token. Request a new one from the login page.</p>
            <Link href="/admin/login" className="block text-xs text-neutral-400 underline hover:text-yellow-400">Back to login</Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input name="password" type="password" required minLength={minLength} autoComplete="new-password" placeholder={`New password (${minLength}+ characters)`} className={inputClass} />
            <input name="confirm" type="password" required minLength={minLength} autoComplete="new-password" placeholder="Repeat new password" className={inputClass} />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button disabled={saving} className="w-full bg-yellow-400 py-3 text-xs font-black uppercase text-neutral-950 disabled:opacity-60">
              {saving ? "Saving..." : "Set new password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
