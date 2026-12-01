"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { StoreNavigationMenu } from "@/components/layout";

export default function TrackPage() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trackingCode = code.trim();
    if (trackingCode) router.push(`/track/${encodeURIComponent(trackingCode)}`);
  }

  return (
    <main className="min-h-[70vh] bg-neutral-950 px-4 py-16 text-neutral-100">
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex justify-end">
          <StoreNavigationMenu />
        </div>
        <div className="border border-neutral-800 bg-neutral-900 p-6 sm:p-8">
        <PackageSearch className="mb-4 h-10 w-10 text-yellow-400" />
        <h1 className="text-3xl font-black uppercase">Track your order</h1>
        <p className="mt-2 text-sm text-neutral-400">Enter the tracking code sent after checkout.</p>
        <form onSubmit={handleSubmit} className="mt-6 flex gap-2">
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="AP..."
            required
            className="min-w-0 flex-1 border border-neutral-700 bg-neutral-950 px-3 py-3 font-mono text-sm uppercase text-white outline-none focus:border-yellow-400"
          />
          <button type="submit" className="bg-yellow-400 px-5 py-3 text-xs font-black uppercase text-neutral-950">
            Track
          </button>
        </form>
        <Link href="/" className="mt-6 inline-block text-xs text-neutral-500 hover:text-white">
          Return to catalog
        </Link>
        </div>
      </div>
    </main>
  );
}
