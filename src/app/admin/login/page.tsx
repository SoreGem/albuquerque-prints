"use client";

import { FormEvent, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [sendingReset, setSendingReset] = useState(false);

  async function requestReset() {
    setResetMessage("");
    setResetError("");
    setSendingReset(true);
    try {
      const response = await fetch("/api/admin/forgot-password", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send the reset email.");
      setResetMessage(data.message);
    } catch (reason) {
      setResetError(reason instanceof Error ? reason.message : "Could not send the reset email.");
    } finally {
      setSendingReset(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: String(form.get("password") ?? "") }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed.");
      router.push("/admin/orders");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-neutral-950 px-4 text-neutral-100">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5 border border-neutral-800 bg-neutral-900 p-6">
        <LockKeyhole className="h-8 w-8 text-yellow-400" />
        <h1 className="text-2xl font-black uppercase">Admin login</h1>
        <input
          name="password"
          type="password"
          required
          placeholder="Password"
          className="w-full border border-neutral-700 bg-neutral-950 px-3 py-3 text-sm outline-none focus:border-yellow-400"
        />
        {error && <p className="text-xs text-red-400">{error}</p>}
        <button disabled={loading} className="w-full bg-yellow-400 py-3 text-xs font-black uppercase text-neutral-950 disabled:opacity-60">
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <div className="space-y-2 border-t border-neutral-800 pt-4 text-center">
          <button
            type="button"
            onClick={requestReset}
            disabled={sendingReset}
            className="text-xs text-neutral-400 underline hover:text-yellow-400 disabled:opacity-60"
          >
            {sendingReset ? "Sending reset link..." : "Forgot password?"}
          </button>
          {resetMessage && <p className="text-xs text-emerald-400">{resetMessage}</p>}
          {resetError && <p className="text-xs text-red-400">{resetError}</p>}
        </div>
      </form>
    </main>
  );
}
