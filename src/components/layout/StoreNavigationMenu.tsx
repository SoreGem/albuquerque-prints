"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Menu, PackageSearch, ShoppingBag, X } from "lucide-react";

const navigationLinks = [
  { href: "/", label: "Catalog", description: "Browse the poster collection", Icon: Home },
  { href: "/cart", label: "Cart", description: "Review your selected prints", Icon: ShoppingBag },
  { href: "/track", label: "Track Order", description: "Check your order status", Icon: PackageSearch },
];

export default function StoreNavigationMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  // Hide the link to the page the visitor is already on (e.g. no "Cart" on the cart page).
  const links = navigationLinks.filter(({ href }) =>
    href === "/" ? pathname !== "/" : pathname !== href && !pathname.startsWith(`${href}/`),
  );

  useEffect(() => {
    if (!isOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        aria-controls="store-navigation-drawer"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-mono uppercase text-white transition-colors hover:border-yellow-400 hover:text-yellow-400"
      >
        <Menu className="h-4 w-4" />
        <span>Menu</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[70]">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <aside
            id="store-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Store navigation"
            className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-neutral-800 bg-neutral-950 text-neutral-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-neutral-800 p-5">
              <div>
                <p className="font-mono text-xs font-bold uppercase text-yellow-400">
                  Navigation
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Where would you like to go?
                </p>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setIsOpen(false)}
                className="border border-neutral-800 p-2 text-neutral-400 transition-colors hover:border-yellow-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="space-y-2 p-4" aria-label="Store">
              {links.map(({ href, label, description, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-4 border border-neutral-800 bg-neutral-900 p-4 transition-colors hover:border-emerald-500/70 hover:bg-neutral-900/70"
                >
                  <Icon className="h-5 w-5 shrink-0 text-emerald-400" />
                  <span>
                    <span className="block text-sm font-bold text-white">{label}</span>
                    <span className="mt-1 block text-xs text-neutral-500">{description}</span>
                  </span>
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
