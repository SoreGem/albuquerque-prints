"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const LINKS = [
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/posters", label: "Posters" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/coupons", label: "Coupons" },
] as const;

export type AdminSection = (typeof LINKS)[number]["label"];

/** Navigation shared by every admin page, so each one offers Logout. */
export function AdminNav({ current }: { current: AdminSection }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  return (
    <nav className="flex flex-wrap gap-2 text-xs font-mono uppercase">
      {LINKS.map((link) =>
        link.label === current ? (
          <Link key={link.href} href={link.href} aria-current="page" className="border border-yellow-400 bg-yellow-400 px-3 py-2 text-neutral-950">
            {link.label}
          </Link>
        ) : (
          <Link key={link.href} href={link.href} className="border border-neutral-700 px-3 py-2 hover:border-yellow-400">
            {link.label}
          </Link>
        ),
      )}
      <button
        type="button"
        onClick={logout}
        disabled={loggingOut}
        className="border border-neutral-700 px-3 py-2 uppercase hover:border-red-400 disabled:opacity-60"
      >
        {loggingOut ? "Logging out..." : "Logout"}
      </button>
    </nav>
  );
}
